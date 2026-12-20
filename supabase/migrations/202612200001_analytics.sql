-- Additive analytics storage. Only the server role can use these relations.
create table public.ng_sessions (
 id uuid primary key, visitor uuid not null, started timestamptz not null default now(),
 seen timestamptz not null default now(), state text not null default 'ACTIVE',
 category text not null, version bigint not null default 1, history jsonb not null default '[]',
 totals jsonb not null default '{}', active int not null default 0, depth int not null default 0,
 duplicates int not null default 0, merges int not null default 0, prior text, last_path text,
 aliases uuid[] not null default '{}'
);
create index ng_sessions_visitor on public.ng_sessions(visitor,seen desc);
create index ng_sessions_due on public.ng_sessions(seen) where state not in ('FINALISED','EXCLUDED');
create table public.ng_receipts(event uuid primary key, session uuid not null references public.ng_sessions, received timestamptz default now());
create index ng_receipts_time on public.ng_receipts(received);
create table public.ng_jobs(
 session uuid references public.ng_sessions, kind text, version bigint not null,
 status text not null default 'PENDING', attempts int not null default 0,
 due timestamptz default now(), synced timestamptz, error text, token uuid,
 primary key(session,kind)
);
create index ng_jobs_due on public.ng_jobs(status,due);
create table public.ng_review(operation text primary key, session uuid not null, visitor uuid not null, excluded boolean not null, changed timestamptz default now());
create index ng_review_session on public.ng_review(session,changed desc);
create table public.ng_counts(day date, reason text, n bigint default 1, primary key(day,reason));
create function public.ng_count(reason_key text) returns void language sql as $$
insert into public.ng_counts values(current_date,reason_key,1) on conflict(day,reason) do update set n=ng_counts.n+1;
$$;
create function public.ng_queue(s public.ng_sessions) returns void language sql as $$
insert into public.ng_jobs(session,kind,version) values(s.id,'sheet',s.version)
on conflict(session,kind) do update set version=excluded.version,
 status=case when ng_jobs.status='CLAIMED' then 'CLAIMED' else 'PENDING' end,
 due=case when ng_jobs.status='CLAIMED' then ng_jobs.due else now() end, attempts=0;
$$;
create table public.ng_rate(key text primary key, expires timestamptz default now()+interval '2 minutes', n int default 1);
alter table public.ng_rate enable row level security;
revoke all on public.ng_rate from public,anon,authenticated;
grant select,insert,update,delete on public.ng_rate to service_role;
create function public.ng_ingest(e jsonb, classification text, rate_key text default null) returns uuid language plpgsql as $$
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
 if found and (s.state in ('FINALISED','EXCLUDED') or s.seen<=ts-interval '30 min') then return null; end if;
 if s.id is null then
  select * into s from public.ng_sessions where visitor=v and seen>ts-interval '30 min' and state not in ('FINALISED','EXCLUDED') order by seen desc limit 1 for update;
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
create function public.ng_exclude(v uuid,candidate uuid,op text,flag boolean) returns void language plpgsql as $$
declare s public.ng_sessions;
begin
 perform pg_advisory_xact_lock(hashtextextended(v::text,0));
 select * into s from public.ng_sessions where visitor=v and (id=candidate or candidate=any(aliases)) for update;
 insert into public.ng_review values(op,coalesce(s.id,candidate),v,flag,clock_timestamp()) on conflict do nothing;
 if not found or s.id is null then return; end if;
 update public.ng_sessions set prior=case when state<>'EXCLUDED' then state else prior end,
 state=case when flag then 'EXCLUDED' else coalesce(prior,'FINALISED') end,version=version+1 where id=s.id returning * into s;
 if flag then update public.ng_jobs set status='CANCELLED' where session=s.id and kind='mail' and status in ('PENDING','RETRY_PENDING','CLAIMED'); end if;
 perform public.ng_queue(s);
end $$;
create function public.ng_tick() returns void language plpgsql as $$
declare s public.ng_sessions;
begin
 update public.ng_jobs set status=case when kind='mail' then 'DELIVERY_UNKNOWN' else 'RETRY_PENDING' end,error='Expired lease' where status='CLAIMED' and due<now();
 update public.ng_sessions set state='IDLE' where state='ACTIVE' and seen<=now()-interval '60 seconds';
 for s in select * from public.ng_sessions where seen<=now()-interval '30 minutes' and state not in ('FINALISED','EXCLUDED') order by seen limit 100 for update skip locked loop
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
create function public.ng_claim() returns setof public.ng_jobs language sql as $$
 update public.ng_jobs set status='CLAIMED',token=gen_random_uuid(),due=now()+interval '5 minutes',attempts=attempts+1
 where (session,kind) in (select session,kind from public.ng_jobs where status in ('PENDING','RETRY_PENDING') and due<=now() order by due limit 4 for update skip locked)
 returning *;
$$;
alter table public.ng_sessions enable row level security;
revoke all on public.ng_sessions from public,anon,authenticated;
grant select,insert,update,delete on public.ng_sessions to service_role;
alter table public.ng_jobs enable row level security;
revoke all on public.ng_jobs from public,anon,authenticated;
grant select,insert,update,delete on public.ng_jobs to service_role;
alter table public.ng_receipts enable row level security;
revoke all on public.ng_receipts from public,anon,authenticated;
grant select,insert,update,delete on public.ng_receipts to service_role;
alter table public.ng_review enable row level security;
revoke all on public.ng_review from public,anon,authenticated;
grant select,insert,update,delete on public.ng_review to service_role;
alter table public.ng_counts enable row level security;
revoke all on public.ng_counts from public,anon,authenticated;
grant select,insert,update,delete on public.ng_counts to service_role;
revoke execute on function public.ng_count from public,anon,authenticated;
grant execute on function public.ng_count to service_role;
revoke execute on function public.ng_queue from public,anon,authenticated;
grant execute on function public.ng_queue to service_role;
revoke execute on function public.ng_ingest from public,anon,authenticated;
grant execute on function public.ng_ingest to service_role;
revoke execute on function public.ng_exclude from public,anon,authenticated;
grant execute on function public.ng_exclude to service_role;
revoke execute on function public.ng_tick from public,anon,authenticated;
grant execute on function public.ng_tick to service_role;
revoke execute on function public.ng_claim from public,anon,authenticated;
grant execute on function public.ng_claim to service_role;
