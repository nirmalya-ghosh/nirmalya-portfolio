create extension if not exists pg_cron;
create extension if not exists pg_net;
create table public.ng_worker_tickets(ticket text primary key, expires timestamptz not null);
alter table public.ng_worker_tickets enable row level security;
revoke all on public.ng_worker_tickets from public, anon, authenticated;
grant select,delete on public.ng_worker_tickets to service_role;

create function public.ng_consume_ticket(candidate text) returns boolean language sql as $$
  with used as (
    delete from public.ng_worker_tickets where ticket=candidate and expires>now() returning 1
  ) select exists(select 1 from used);
$$;
revoke execute on function public.ng_consume_ticket(text) from public,anon,authenticated;
grant execute on function public.ng_consume_ticket(text) to service_role;

create function public.ng_dispatch_due() returns void language plpgsql as $$
declare token text;
begin
  delete from public.ng_worker_tickets where expires<=now();
  if exists(select 1 from public.ng_sessions where state not in ('FINALISED','EXCLUDED')
            and seen<=now()-interval '10 minutes')
     or exists(select 1 from public.ng_jobs where status in ('PENDING','RETRY_PENDING','CLAIMED') and due<=now())
     or not exists(select 1 from public.ng_counts where day=current_date and reason='RECONCILED') then
    token:=replace(gen_random_uuid()::text,'-','');
    insert into public.ng_worker_tickets values(token,now()+interval '90 seconds');
    perform net.http_post(url:='https://nirmalya-portfolio.vercel.app/api/analytics-worker',
      headers:=jsonb_build_object('x-worker-ticket',token),body:='{}'::jsonb,timeout_milliseconds:=65000);
  end if;
end $$;
revoke execute on function public.ng_dispatch_due() from public,anon,authenticated,service_role;
select cron.schedule('portfolio-due-reports','*/2 * * * *','select public.ng_dispatch_due()');
