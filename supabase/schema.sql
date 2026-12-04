-- ArevChat database schema
-- Run this in Supabase SQL Editor

create extension if not exists "pgcrypto";

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null,
  display_name text,
  avatar_url text,
  public_key jsonb,
  is_verified boolean default false,
  is_banned boolean default false,
  last_seen timestamptz default now(),
  created_at timestamptz default now()
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now()
);

create table if not exists conversation_members (
  conversation_id uuid not null references conversations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  primary key (conversation_id, user_id)
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations on delete cascade,
  sender_id uuid not null references auth.users on delete cascade,
  ciphertext text not null,
  iv text not null,
  ephemeral_public_key jsonb,
  recipient_wrapped_key text,
  recipient_wrapped_iv text,
  sender_wrapped_key text,
  sender_wrapped_iv text,
  sender_fingerprint text,
  recovery_ciphertext text,
  deleted_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists app_settings (
  key text primary key,
  value jsonb
);

create index if not exists messages_conversation_idx
on messages (conversation_id, created_at);

create index if not exists conversation_members_user_idx
on conversation_members (user_id);

alter table profiles enable row level security;
alter table conversations enable row level security;
alter table conversation_members enable row level security;
alter table messages enable row level security;
alter table app_settings enable row level security;

drop policy if exists "profiles are readable" on profiles;
drop policy if exists "users update own profile" on profiles;
drop policy if exists "users insert own profile" on profiles;

drop policy if exists "conversation members readable" on conversation_members;
drop policy if exists "users create memberships" on conversation_members;
drop policy if exists "members can create conversation" on conversation_members;

drop policy if exists "messages readable by members" on messages;
drop policy if exists "members can send messages" on messages;
drop policy if exists "senders can delete own messages" on messages;

drop policy if exists "app settings readable" on app_settings;

create policy "profiles are readable"
on profiles for select
using (true);

create policy "users update own profile"
on profiles for update
using (auth.uid() = id);

create policy "users insert own profile"
on profiles for insert
with check (auth.uid() = id);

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
  or exists (
    select 1
    from conversation_members existing
    where existing.conversation_id = conversation_members.conversation_id
      and existing.user_id = auth.uid()
  )
);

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

create policy "app settings readable"
on app_settings for select
using (true);
