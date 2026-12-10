-- Run once after CLOUD-V4.4.sql, in an isolated TEST project. Administrator only.
begin;
create table public.ga84_school_backup (
 uid uuid primary key references public.ga44_accounts(uid) on delete cascade,
 revision integer not null check(revision between 1 and 2147483646),
 payload jsonb check(payload is null or (jsonb_typeof(payload)='object' and octet_length(payload::text)<=2700100)),
 updated_at timestamptz not null default now()
);
alter table public.ga84_school_backup enable row level security;
revoke all on public.ga84_school_backup from public,anon,authenticated;
create function public.ga84_get() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r public.ga84_school_backup%rowtype;
begin
 if not exists(select 1 from public.ga44_accounts where uid=auth.uid() and role='teacher') then raise exception 'Access denied'; end if;
 select * into r from public.ga84_school_backup where uid=auth.uid();
 return jsonb_build_object('revision',coalesce(r.revision,0),'payload',r.payload);
end; $$;
create function public.ga84_write(p_expected integer,p_payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_revision integer;
begin
 -- Serialize even the first write by locking the provisioned account row.
 perform 1 from public.ga44_accounts where uid=v_uid and role='teacher' for update;
 if not found then raise exception 'Access denied'; end if;
 if p_expected is null or p_expected<0 or p_expected>=2147483646 then raise exception 'Invalid revision'; end if;
 if p_payload is not null then
  if jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>2700100 then raise exception 'Invalid payload'; end if;
  if not (p_payload ?& array['format','version','salt','iv','ciphertext']) or (select count(*) from jsonb_object_keys(p_payload))<>5 or p_payload->>'format' is distinct from 'GA365-school-cloud' or p_payload->'version' is distinct from '1'::jsonb or jsonb_typeof(p_payload->'salt') is distinct from 'string' or jsonb_typeof(p_payload->'iv') is distinct from 'string' or jsonb_typeof(p_payload->'ciphertext') is distinct from 'string' then raise exception 'Invalid payload'; end if;
  if length(p_payload->>'salt')<>24 or length(p_payload->>'iv')<>16 or length(p_payload->>'ciphertext')<24 then raise exception 'Invalid payload'; end if;
 end if;
 select revision into v_revision from public.ga84_school_backup where uid=v_uid;
 if coalesce(v_revision,0)<>p_expected then raise exception 'Revision conflict'; end if;
 insert into public.ga84_school_backup(uid,revision,payload) values(v_uid,p_expected+1,p_payload)
 on conflict(uid) do update set revision=excluded.revision,payload=excluded.payload,updated_at=now();
 return jsonb_build_object('revision',p_expected+1);
end; $$;
revoke all on function public.ga84_get(),public.ga84_write(integer,jsonb) from public,anon,authenticated;
grant execute on function public.ga84_get(),public.ga84_write(integer,jsonb) to authenticated;
commit;
