-- Run once AFTER CLOUD-V4.4.sql and CLOUD-V8.4.sql in a dedicated TEST project.
-- Existing ga84 backups are retained. Explicitly provision active teacher IAM entries.
-- Legacy ga44 classroom RPC permissions are INDEPENDENT of this registry.
begin;
create table public.ga85_accounts (
 uid uuid primary key references auth.users(id) on delete cascade,
 role text not null check(role in ('student','teacher','manager')),
 alias text not null unique check(alias ~ '^[A-Za-z0-9_-]{2,24}$'),
 active boolean not null default true,
 revision integer not null default 1 check(revision between 1 and 2147483646)
);
create table public.ga85_audit (
 id bigint generated always as identity primary key,
 actor uuid not null,
 target uuid not null,
 action text not null check(action in ('enable','disable')),
 revision integer not null,
 happened_at timestamptz not null default now()
);
alter table public.ga85_accounts enable row level security;
alter table public.ga85_audit enable row level security;
revoke all on public.ga85_accounts,public.ga85_audit from public,anon,authenticated;
create function public.ga85_me() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('uid',uid,'role',role,'alias',alias,'active',active,'revision',revision) from public.ga85_accounts where uid=auth.uid() and active;
$$;
create function public.ga85_list(p_offset integer) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.ga85_accounts where uid=auth.uid() and role='manager' and active) then raise exception 'Access denied'; end if;
 if p_offset is null or p_offset<0 or p_offset>10000 or p_offset%100<>0 then raise exception 'Invalid offset'; end if;
 return (select coalesce(jsonb_agg(to_jsonb(r) order by r.alias,r.uid),'[]'::jsonb) from (select uid,role,alias,active,revision from public.ga85_accounts order by alias,uid limit 100 offset p_offset) r);
end; $$;
create function public.ga85_audit_list() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.ga85_accounts where uid=auth.uid() and role='manager' and active) then raise exception 'Access denied'; end if;
 return (select coalesce(jsonb_agg(to_jsonb(r)-'id' order by r.id desc),'[]'::jsonb) from (select id::text as event_id,actor,target,action,revision,happened_at,id from public.ga85_audit order by id desc limit 100) r);
end; $$;
create function public.ga85_set_active(p_uid uuid,p_expected integer,p_active boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare target_row public.ga85_accounts%rowtype; next_rev integer;
begin
 -- Lock actor row so revocation cannot race this mutation.
 perform 1 from public.ga85_accounts where uid=auth.uid() and role='manager' and active for update;
 if not found then raise exception 'Access denied'; end if;
 if p_uid is null or p_uid=auth.uid() or p_active is null or p_expected is null then raise exception 'Invalid target'; end if;
 select * into target_row from public.ga85_accounts where uid=p_uid and role in ('student','teacher') for update;
 if not found then raise exception 'Access denied'; end if;
 if target_row.revision<>p_expected or p_expected>=2147483646 then raise exception 'Revision conflict'; end if;
 if target_row.active=p_active then raise exception 'No change'; end if;
 update public.ga85_accounts set active=p_active,revision=revision+1 where uid=p_uid returning revision into next_rev;
 insert into public.ga85_audit(actor,target,action,revision) values(auth.uid(),p_uid,case when p_active then 'enable' else 'disable' end,next_rev);
 return jsonb_build_object('uid',p_uid,'active',p_active,'revision',next_rev);
end; $$;
revoke all on function public.ga85_me(),public.ga85_list(integer),public.ga85_audit_list(),public.ga85_set_active(uuid,integer,boolean) from public,anon,authenticated;
grant execute on function public.ga85_me(),public.ga85_list(integer),public.ga85_audit_list(),public.ga85_set_active(uuid,integer,boolean) to authenticated;
-- Reuse v8.4 snapshot logic; add explicit active teacher IAM check to BOTH RPCs.
create or replace function public.ga84_get() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r public.ga84_school_backup%rowtype;
begin
 if not exists(select 1 from public.ga85_accounts where uid=auth.uid() and role='teacher' and active) or not exists(select 1 from public.ga44_accounts where uid=auth.uid() and role='teacher') then raise exception 'Access denied'; end if;
 select * into r from public.ga84_school_backup where uid=auth.uid();
 return jsonb_build_object('revision',coalesce(r.revision,0),'payload',r.payload);
end; $$;
create or replace function public.ga84_write(p_expected integer,p_payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_revision integer;
begin
 -- Lock the IAM row first, serializing permission changes against writes.
 perform 1 from public.ga85_accounts where uid=v_uid and role='teacher' and active for update;
 if not found then raise exception 'Access denied'; end if;
 -- Serialize even the first write by locking the provisioned legacy account row.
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
