create or replace function public.ng_ingest(e jsonb, classification text, rate_key text default null) returns uuid language plpgsql as $$
declare v uuid:=(e->>'visitor')::uuid; candidate uuid:=(e->>'session')::uuid; s public.ng_sessions;
 k text; seconds int; remaining int; first_event boolean; ts timestamptz;
begin
 perform pg_advisory_xact_lock(hashtextextended(v::text,0));
 if rate_key is not null then
  insert into public.ng_rate(key) values(rate_key) on conflict(key) do update set n=ng_rate.n+1 returning n into remaining;
  if remaining>180 then perform public.ng_count('RATE_LIMIT');return null;end if;
 end if;
 ts:=clock_timestamp();
 if exists(select from public.ng_review where session=candidate and visitor=v order by changed desc limit 1) and
 (select excluded from public.ng_review where session=candidate and visitor=v order by changed desc limit 1) then return null; end if;
 select * into s from public.ng_sessions where visitor=v and (id=candidate or candidate=any(aliases)) for update;
 if found and (s.state in ('FINALISED','EXCLUDED') or s.seen<=ts-interval '10 min') then return null; end if;
 if s.id is null then
  select * into s from public.ng_sessions where visitor=v and seen>ts-interval '10 min' and state not in ('FINALISED','EXCLUDED') order by seen desc limit 1 for update;
  if found then
    s.aliases:=array_append(s.aliases,candidate); s.merges:=s.merges+1;
  else
    insert into public.ng_sessions(id,visitor,started,seen,category) values(candidate,v,ts,ts,classification) returning * into s;
  end if;
 end if;
 insert into public.ng_receipts(event,session) values((e->>'event')::uuid,s.id) on conflict do nothing;
 if not found then
  update public.ng_sessions set duplicates=duplicates+1 where id=s.id;
  return s.id;
 end if;
 first_event:=s.history='[]';
 if classification<>'Visitor' then s.category:=classification; end if;
 remaining:=greatest(0,floor(extract(epoch from ts-s.started))::int-s.active);
 for k,seconds in select key,value::integer from jsonb_each_text(e->'times') loop
  seconds:=least(remaining,seconds);
  s.totals:=jsonb_set(s.totals,array[k],to_jsonb(coalesce((s.totals->>k)::int,0)+seconds));
  remaining:=remaining-seconds; s.active:=s.active+seconds;
 end loop;
 if s.version>1500 then perform public.ng_count('RATE_LIMIT');return null;end if;
 if s.version>60 and s.version>extract(epoch from ts-s.started)*2 then s.category:='Suspected automation'; end if;
 if first_event or e->>'kind' in ('page','start') or jsonb_array_length(e->'clicks')>0 then
  if e->>'kind' in ('start','page') and e ? 'pageView' and s.history @> jsonb_build_array(jsonb_build_object('pageView',e->>'pageView')) then
   update public.ng_sessions set duplicates=duplicates+1 where id=s.id;
   return s.id;
  end if;
  s.history:=s.history||jsonb_build_array(e||jsonb_build_object('session',s.id,'times','{}'::jsonb,
     'kind',case when first_event then 'start' when e->>'kind'='start' then 'page' else e->>'kind' end,'at',ts));
 end if;
 update public.ng_sessions set seen=ts,depth=greatest(depth,(e->>'depth')::int),totals=s.totals,active=s.active,
  last_path=e->>'path',history=s.history,version=version+1,category=s.category,aliases=s.aliases,merges=s.merges,
  state=case when e->>'checkpoint'='true' then 'CHECKPOINTED' else 'ACTIVE' end where id=s.id returning * into s;
 if s.category='Visitor' or exists(select from public.ng_jobs where session=s.id) then perform public.ng_queue(s); end if;
 return s.id;
end $$;
create or replace function public.ng_tick() returns void language plpgsql as $$
declare s public.ng_sessions;
begin
 update public.ng_jobs set status=case when kind='mail' then 'DELIVERY_UNKNOWN' else 'RETRY_PENDING' end,error='Expired lease' where status='CLAIMED' and due<now();
 update public.ng_sessions set state='IDLE' where state='ACTIVE' and seen<=now()-interval '60 seconds';
 for s in select * from public.ng_sessions where seen<=now()-interval '10 minutes' and state not in ('FINALISED','EXCLUDED') order by seen limit 100 for update skip locked loop
  update public.ng_sessions set state='FINALISED',version=version+1 where id=s.id returning * into s;
  if s.category='Visitor' then
   perform public.ng_queue(s);
   if not exists(select 1 from public.nirmalya_portfolio_store where id='visitmail-'||s.visitor||'-'||s.id) then
    insert into public.ng_jobs(session,kind,version) values(s.id,'mail',s.version) on conflict do nothing;
   else perform public.ng_count('MAIL_LOCK'); end if;
  end if;
 end loop;
 delete from public.ng_rate where expires<now();
 delete from public.ng_receipts where received<now()-interval '2 days' and session in (select id from public.ng_sessions where state='FINALISED');
end $$;

-- Claim only the first unsynced sheet delivery. The regular worker owns retries.
create function public.ng_first_sheet(sid uuid) returns setof public.ng_jobs language sql as $$
 update public.ng_jobs set status='CLAIMED',token=gen_random_uuid(),due=now()+interval '5 minutes',attempts=1
 where session=sid and kind='sheet' and status='PENDING' and synced is null and attempts=0 and token is null
 returning *;
$$;
revoke execute on function public.ng_first_sheet(uuid) from public,anon,authenticated;
grant execute on function public.ng_first_sheet(uuid) to service_role;
