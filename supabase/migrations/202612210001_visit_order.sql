-- Use the browser timestamp only to order arrivals during the last-tab grace period.
-- Session duration, rate limits, active time and expiry still use the server clock.
alter table public.ng_sessions add column if not exists last_signal_ms bigint;

create or replace function public.ng_ingest(e jsonb, classification text, rate_key text default null) returns uuid language plpgsql as $$
declare v uuid:=(e->>'visitor')::uuid; candidate uuid:=(e->>'session')::uuid; s public.ng_sessions;
 k text; seconds int; remaining int; first_event boolean; ts timestamptz;
 is_page boolean:=e->>'kind' in ('start','page');
 event_ms bigint:=(e->>'timestamp')::bigint;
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

 -- Preserve reload protection for sessions already open when this migration runs.
 if not first_event and s.last_signal_ms is null then
  select max((h->>'timestamp')::bigint) into s.last_signal_ms
  from jsonb_array_elements(s.history) h where h->>'kind' in ('start','page');
 end if;

 if first_event or is_page or jsonb_array_length(e->'clicks')>0 then
  -- Clicks carry the same pageView ID and can arrive ahead of the page request.
  if is_page and e ? 'pageView' and exists (
   select from jsonb_array_elements(s.history) h
   where h->>'kind' in ('start','page') and h->>'pageView'=e->>'pageView'
  ) then
   update public.ng_sessions set duplicates=duplicates+1 where id=s.id;
   return s.id;
  end if;
  s.history:=s.history||jsonb_build_array(e||jsonb_build_object('session',s.id,'times','{}'::jsonb,
     'kind',case when not is_page then e->>'kind'
                 when s.history @> '[{"kind":"start"}]' then 'page' else 'start' end,'at',ts));
 end if;

 -- Keep late data, but only a current signal may reopen or close the session.
 -- A passive blur checkpoint must not supersede an exit or a newer navigation.
 if s.last_signal_ms is null or event_ms is null or event_ms>=s.last_signal_ms then
  s.last_path:=e->>'path';
  s.state:=case when e->>'checkpoint'='true' then 'CHECKPOINTED' else 'ACTIVE' end;
  if e->>'closing'='true' or e->>'checkpoint' is distinct from 'true' then
   s.exit_event:=case when e->>'closing'='true' then (e->>'event')::uuid else null end;
   s.last_signal_ms:=coalesce(event_ms,s.last_signal_ms);
  end if;
 end if;
 update public.ng_sessions set seen=ts,depth=greatest(depth,(e->>'depth')::int),totals=s.totals,active=s.active,
  last_path=s.last_path,history=s.history,version=version+1,category=s.category,aliases=s.aliases,merges=s.merges,
  exit_event=s.exit_event,last_signal_ms=s.last_signal_ms,state=s.state where id=s.id returning * into s;
 if s.category='Visitor' or exists(select from public.ng_jobs where session=s.id) then perform public.ng_queue(s); end if;
 return s.id;
end $$;

-- Keep the time-zone conversion on the two bounds so the index can select one day.
create index if not exists ng_sessions_eligible_started on public.ng_sessions(started)
 where category='Visitor' and state<>'EXCLUDED';

create or replace function public.ng_daily_traffic(ist_day date)
returns jsonb language sql stable strict security invoker set search_path=pg_catalog as $$
 select jsonb_build_object(
  'date',ist_day,
  'visits',count(*),
  'uniqueBrowsers',count(distinct s.visitor),
  'pageViews',coalesce(sum((
   select count(*) from jsonb_array_elements(s.history) h where h->>'kind' in ('start','page')
  )),0)
 )
 from public.ng_sessions s
 where s.category='Visitor' and s.state<>'EXCLUDED'
   and s.started >= (ist_day::timestamp at time zone 'Asia/Kolkata')
   and s.started < ((ist_day+1)::timestamp at time zone 'Asia/Kolkata');
$$;
revoke execute on function public.ng_daily_traffic(date) from public,anon,authenticated;
grant execute on function public.ng_daily_traffic(date) to service_role;
