-- Run once in a NEW dedicated Supabase test project, as project administrator.
-- No direct Data API table access; RPC functions enforce identity and class scope.
begin;
create table public.ga44_accounts (
 uid uuid primary key references auth.users(id) on delete cascade,
 role text not null check (role in ('teacher','student')),
 alias text not null unique check (alias ~ '^[A-Za-z0-9_-]{2,24}$')
);
create table public.ga44_rooms (
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.ga44_accounts(uid) on delete cascade,
 title text not null check(char_length(title) between 1 and 100),
 invite uuid not null unique default gen_random_uuid(), joining boolean not null default true
);
create table public.ga44_members (
 room uuid references public.ga44_rooms(id) on delete cascade, student uuid references public.ga44_accounts(uid) on delete cascade,
 primary key(room,student)
);
create table public.ga44_tasks (
 id uuid primary key default gen_random_uuid(), room uuid not null references public.ga44_rooms(id) on delete cascade,
 title text not null check(char_length(title) between 1 and 120), body text not null check(char_length(body) between 1 and 4000),
 due timestamptz not null, created_at timestamptz not null default now()
);
create table public.ga44_submissions (
 task uuid references public.ga44_tasks(id) on delete cascade, student uuid references public.ga44_accounts(uid) on delete cascade,
 answer text not null check(char_length(answer) between 1 and 6000), submitted_at timestamptz not null default now(),
 score numeric(4,2) check(score between 0 and 10), feedback text check(char_length(feedback)<=1000),
 primary key(task,student)
);
create index ga44_member_student on public.ga44_members(student);
create index ga44_task_room on public.ga44_tasks(room);
alter table public.ga44_accounts enable row level security;
alter table public.ga44_rooms enable row level security;
alter table public.ga44_members enable row level security;
alter table public.ga44_tasks enable row level security;
alter table public.ga44_submissions enable row level security;
revoke all on public.ga44_accounts,public.ga44_rooms,public.ga44_members,public.ga44_tasks,public.ga44_submissions from public,anon,authenticated;
-- All RPCs use fully qualified tables and an empty search path. No dynamic SQL.
create function public.ga44_me() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('role',a.role,'alias',a.alias) from public.ga44_accounts a where a.uid=auth.uid();
$$;
create function public.ga44_list() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'title',r.title,'teacher',r.owner=auth.uid()) order by r.title),'[]'::jsonb)
 from public.ga44_rooms r join public.ga44_accounts a on a.uid=auth.uid()
 where (a.role='teacher' and r.owner=a.uid) or (a.role='student' and exists(select 1 from public.ga44_members m where m.room=r.id and m.student=a.uid));
$$;
create function public.ga44_create(p_title text) returns uuid language plpgsql security definer set search_path='' as $$
 declare v_id uuid;
 begin
 if not exists(select 1 from public.ga44_accounts where uid=auth.uid() and role='teacher') then raise exception 'Access denied'; end if;
 perform 1 from public.ga44_accounts where uid=auth.uid() for update;
 if (select count(*) from public.ga44_rooms where owner=auth.uid())>=20 then raise exception 'Room limit'; end if;
 insert into public.ga44_rooms(owner,title) values(auth.uid(),trim(p_title)) returning id into v_id; return v_id;
 end; $$;
create function public.ga44_join(p_code uuid) returns uuid language plpgsql security definer set search_path='' as $$
 declare r uuid;
 begin
 if not exists(select 1 from public.ga44_accounts where uid=auth.uid() and role='student') then raise exception 'Access denied'; end if;
 perform 1 from public.ga44_accounts where uid=auth.uid() for update;
 select id into r from public.ga44_rooms where invite=p_code and joining for update;
 if r is null then raise exception 'Invalid or closed invitation'; end if;
 if exists(select 1 from public.ga44_members where room=r and student=auth.uid()) then return r; end if;
 if (select count(*) from public.ga44_members where room=r)>=100 or (select count(*) from public.ga44_members where student=auth.uid())>=20 then raise exception 'Membership limit'; end if;
 insert into public.ga44_members(room,student) values(r,auth.uid()); return r;
 end; $$;
create function public.ga44_room(p_room uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
 declare r public.ga44_rooms%rowtype; v_role text; is_teacher boolean;
 begin
 select role into v_role from public.ga44_accounts where uid=auth.uid();
 select * into r from public.ga44_rooms where id=p_room;
 is_teacher:=coalesce(v_role='teacher' and r.owner=auth.uid(),false);
 if r.id is null or not (is_teacher or coalesce(v_role='student' and exists(select 1 from public.ga44_members where room=p_room and student=auth.uid()),false)) then raise exception 'Access denied'; end if;
 return jsonb_build_object('id',r.id,'title',r.title,'teacher',is_teacher,'invite',case when is_teacher then r.invite end,'joining',case when is_teacher then r.joining end,
 'members',case when is_teacher then (select coalesce(jsonb_agg(jsonb_build_object('id',a.uid,'alias',a.alias) order by a.alias),'[]'::jsonb) from public.ga44_members m join public.ga44_accounts a on a.uid=m.student where m.room=p_room) else '[]'::jsonb end,
 'tasks',(select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'body',t.body,'due',t.due,'count',case when is_teacher then (select count(*) from public.ga44_submissions s join public.ga44_members m on m.student=s.student and m.room=p_room where s.task=t.id) end,'mine',case when not is_teacher then (select jsonb_build_object('answer',s.answer,'score',s.score,'feedback',s.feedback,'submitted_at',s.submitted_at) from public.ga44_submissions s where s.task=t.id and s.student=auth.uid()) end) order by t.created_at desc),'[]'::jsonb) from public.ga44_tasks t where t.room=p_room));
 end; $$;
create function public.ga44_invite(p_room uuid,p_open boolean) returns void language plpgsql security definer set search_path='' as $$
 begin
 update public.ga44_rooms set invite=gen_random_uuid(),joining=p_open where id=p_room and owner=auth.uid() and exists(select 1 from public.ga44_accounts where uid=auth.uid() and role='teacher');
 if not found then raise exception 'Access denied'; end if;
 end; $$;
create function public.ga44_remove(p_room uuid,p_student uuid) returns void language plpgsql security definer set search_path='' as $$
 begin
 perform 1 from public.ga44_rooms where id=p_room and owner=auth.uid() and exists(select 1 from public.ga44_accounts where uid=auth.uid() and role='teacher') for update;
 if not found then raise exception 'Access denied'; end if;
 -- Remove associated answers as well; close/rotate invitation to prevent rejoining with old code.
 delete from public.ga44_submissions s using public.ga44_tasks t where s.task=t.id and t.room=p_room and s.student=p_student;
 delete from public.ga44_members where room=p_room and student=p_student;
 update public.ga44_rooms set invite=gen_random_uuid(),joining=false where id=p_room;
 end; $$;
create function public.ga44_assign(p_room uuid,p_title text,p_body text,p_due timestamptz) returns uuid language plpgsql security definer set search_path='' as $$
 declare v_id uuid;
 begin
 perform 1 from public.ga44_rooms where id=p_room and owner=auth.uid() and exists(select 1 from public.ga44_accounts where uid=auth.uid() and role='teacher') for update;
 if not found then raise exception 'Access denied'; end if;
 if p_due is null or p_due<=now() or p_due>now()+interval '365 days' then raise exception 'Invalid deadline'; end if;
 if (select count(*) from public.ga44_tasks where room=p_room)>=50 then raise exception 'Assignment limit'; end if;
 insert into public.ga44_tasks(room,title,body,due) values(p_room,trim(p_title),trim(p_body),p_due) returning id into v_id; return v_id;
 end; $$;
create function public.ga44_submit(p_task uuid,p_answer text) returns void language plpgsql security definer set search_path='' as $$
 declare r uuid; deadline timestamptz;
 begin
 select room,due into r,deadline from public.ga44_tasks where id=p_task;
 if not exists(select 1 from public.ga44_accounts where uid=auth.uid() and role='student') or r is null then raise exception 'Access denied'; end if;
 perform 1 from public.ga44_rooms where id=r for update;
 if not exists(select 1 from public.ga44_members where room=r and student=auth.uid()) then raise exception 'Access denied'; end if;
 if deadline<=clock_timestamp() then raise exception 'Deadline passed'; end if;
 insert into public.ga44_submissions(task,student,answer) values(p_task,auth.uid(),trim(p_answer))
 on conflict(task,student) do update set answer=excluded.answer,submitted_at=clock_timestamp() where ga44_submissions.score is null;
 if not found then raise exception 'Already graded'; end if;
 end; $$;
create function public.ga44_results(p_task uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
 declare r uuid;
 begin
 select t.room into r from public.ga44_tasks t join public.ga44_rooms c on c.id=t.room where t.id=p_task and c.owner=auth.uid() and exists(select 1 from public.ga44_accounts where uid=auth.uid() and role='teacher');
 if r is null then raise exception 'Access denied'; end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',a.uid,'alias',a.alias,'answer',s.answer,'score',s.score,'feedback',s.feedback,'submitted_at',s.submitted_at) order by a.alias),'[]'::jsonb) from public.ga44_members m join public.ga44_accounts a on a.uid=m.student left join public.ga44_submissions s on s.task=p_task and s.student=m.student where m.room=r);
 end; $$;
create function public.ga44_grade(p_task uuid,p_student uuid,p_score numeric,p_feedback text) returns void language plpgsql security definer set search_path='' as $$
 declare r uuid;
 begin
 select t.room into r from public.ga44_tasks t join public.ga44_rooms c on c.id=t.room where t.id=p_task and c.owner=auth.uid() and exists(select 1 from public.ga44_accounts where uid=auth.uid() and role='teacher');
 if r is null then raise exception 'Access denied'; end if;
 perform 1 from public.ga44_rooms where id=r for update;
 if p_score is null or p_score<0 or p_score>10 or p_score<>round(p_score,2) or p_feedback is null or char_length(p_feedback)>1000 then raise exception 'Invalid grade'; end if;
 update public.ga44_submissions set score=p_score,feedback=p_feedback where task=p_task and student=p_student and exists(select 1 from public.ga44_members where room=r and student=p_student);
 if not found then raise exception 'Submission not found'; end if;
 end; $$;
-- Explicit grants, limited to signed-in users; server still checks account allowlist.
revoke all on function public.ga44_me(),public.ga44_list(),public.ga44_create(text),public.ga44_join(uuid),public.ga44_room(uuid),public.ga44_invite(uuid,boolean),public.ga44_remove(uuid,uuid),public.ga44_assign(uuid,text,text,timestamptz),public.ga44_submit(uuid,text),public.ga44_results(uuid),public.ga44_grade(uuid,uuid,numeric,text) from public,anon,authenticated;
grant execute on function public.ga44_me(),public.ga44_list(),public.ga44_create(text),public.ga44_join(uuid),public.ga44_room(uuid),public.ga44_invite(uuid,boolean),public.ga44_remove(uuid,uuid),public.ga44_assign(uuid,text,text,timestamptz),public.ga44_submit(uuid,text),public.ga44_results(uuid),public.ga44_grade(uuid,uuid,numeric,text) to authenticated;
commit;
