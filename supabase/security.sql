-- AREVCHAT SECURITY FIX
-- Выполнять по одному блоку.
-- Не запускать, если политика уже существует.

-- 1. Удалить старые политики profiles
drop policy if exists "profiles are readable" on profiles;
drop policy if exists "users update own profile" on profiles;
drop policy if exists "users insert own profile" on profiles;

-- 2. Создать безопасные политики profiles
create policy "profiles are readable"
on profiles for select
using (true);

create policy "users update own profile"
on profiles for update
using (auth.uid() = id)
with check (
  auth.uid() = id
  and is_verified = (select is_verified from profiles where id = auth.uid())
  and is_banned = (select is_banned from profiles where id = auth.uid())
);

create policy "users insert own profile"
on profiles for insert
with check (
  auth.uid() = id
  and is_verified = false
  and is_banned = false
);

-- 3. Удалить старые политики conversation_members
drop policy if exists "conversation members readable" on conversation_members;
drop policy if exists "users create memberships" on conversation_members;
drop policy if exists "members can create conversation" on conversation_members;

-- 4. Создать безопасные политики conversation_members
create policy "conversation members readable"
on conversation_members for select
using (
  auth.uid() = user_id
  or exists (
    select 1
    from conversation_members cm
    where cm.conversation_id = conversation_members.conversation_id
      and cm.user_id = auth.uid()
  )
);

create policy "members can create conversation"
on conversation_members
for insert
with check (
  auth.uid() = user_id
  and not exists (
    select 1
    from conversation_members existing
    where existing.conversation_id = conversation_members.conversation_id
      and existing.user_id <> auth.uid()
  )
);

-- 5. Удалить старые политики messages
drop policy if exists "messages readable by members" on messages;
drop policy if exists "members can send messages" on messages;
drop policy if exists "senders can delete own messages" on messages;

-- 6. Создать безопасные политики messages
create policy "messages readable by members"
on messages for select
using (
  exists (
    select 1
    from conversation_members cm
    where cm.conversation_id = messages.conversation_id
      and cm.user_id = auth.uid()
  )
);

create policy "members can send messages"
on messages for insert
with check (
  auth.uid() = sender_id
  and exists (
    select 1
    from conversation_members cm
    where cm.conversation_id = messages.conversation_id
      and cm.user_id = auth.uid()
  )
);

create policy "senders can delete own messages"
on messages for update
using (auth.uid() = sender_id);

-- 7. Проверить политики
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
