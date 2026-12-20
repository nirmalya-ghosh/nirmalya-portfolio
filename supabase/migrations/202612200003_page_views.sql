-- Only claim pending sheet work. Never take mail, in-flight jobs or scheduled retries.
create function public.ng_page_sheet(sid uuid) returns setof public.ng_jobs language sql as $$
 update public.ng_jobs set status='CLAIMED',token=gen_random_uuid(),due=now()+interval '5 minutes',attempts=attempts+1
 where session=sid and kind='sheet' and status='PENDING' and due<=now()
 returning *;
$$;
revoke execute on function public.ng_page_sheet(uuid) from public,anon,authenticated;
grant execute on function public.ng_page_sheet(uuid) to service_role;
