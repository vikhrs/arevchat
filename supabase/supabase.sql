-- ============================================================
-- AREVCHAT SECURITY HARDENING — FULL FIXED SQL
-- Выполнять блоками, по одному.
-- Не запускать повторно, если уже выполнено.
-- ============================================================


-- ============================================================
-- 0. Включить RLS
-- ============================================================

alter table public.profiles enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;


-- ============================================================
-- 1. Безопасная функция проверки участника беседы
-- ============================================================

create or replace function public.is_conversation_member(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.conversation_members
    where conversation_id = p_conversation_id
      and user_id = auth.uid()
  );
$$;

revoke execute on function public.is_conversation_member(uuid)
from anon, authenticated, public;

grant execute on function public.is_conversation_member(uuid)
to authenticated;


-- ============================================================
-- 2. Удалить старые политики profiles
-- ============================================================

drop policy if exists "profiles are readable" on public.profiles;
drop policy if exists "users update own profile" on public.profiles;
drop policy if exists "users insert own profile" on public.profiles;


-- ============================================================
-- 3. Безопасные политики profiles
-- ============================================================

create policy "profiles are readable"
on public.profiles
for select
to authenticated
using (true);

create policy "users insert own profile"
on public.profiles
for insert
to authenticated
with check (
  auth.uid() = id
  and is_verified = false
  and is_banned = false
);

create policy "users update own profile"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (
  auth.uid() = id
  and is_verified = (
    select is_verified
    from public.profiles
    where id = auth.uid()
  )
  and is_banned = (
    select is_banned
    from public.profiles
    where id = auth.uid()
  )
);


-- ============================================================
-- 4. Удалить старые политики conversation_members
-- ============================================================

drop policy if exists "conversation members readable" on public.conversation_members;
drop policy if exists "members can create conversation" on public.conversation_members;


-- ============================================================
-- 5. Безопасные политики conversation_members
-- ============================================================

create policy "conversation members readable"
on public.conversation_members
for select
to authenticated
using (
  auth.uid() = user_id
  or public.is_conversation_member(conversation_id)
);

create policy "members can create conversation"
on public.conversation_members
for insert
to authenticated
with check (
  auth.uid() = user_id
  and not exists (
    select 1
    from public.conversation_members existing
    where existing.conversation_id = conversation_members.conversation_id
      and existing.user_id <> auth.uid()
  )
);


-- ============================================================
-- 6. Удалить старые политики messages
-- ============================================================

drop policy if exists "messages readable by members" on public.messages;
drop policy if exists "members can send messages" on public.messages;
drop policy if exists "senders can delete own messages" on public.messages;


-- ============================================================
-- 7. Безопасные политики messages
-- ============================================================

create policy "messages readable by members"
on public.messages
for select
to authenticated
using (
  public.is_conversation_member(conversation_id)
);

create policy "members can send messages"
on public.messages
for insert
to authenticated
with check (
  auth.uid() = sender_id
  and public.is_conversation_member(conversation_id)
);

create policy "senders can delete own messages"
on public.messages
for update
to authenticated
using (
  auth.uid() = sender_id
  and public.is_conversation_member(conversation_id)
)
with check (
  auth.uid() = sender_id
  and public.is_conversation_member(conversation_id)
  and conversation_id = (
    select conversation_id
    from public.messages
    where id = messages.id
  )
  and sender_id = (
    select sender_id
    from public.messages
    where id = messages.id
  )
);


-- ============================================================
-- 8. Проверить политики
-- ============================================================

select
  tablename,
  policyname,
  cmd,
  roles
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
