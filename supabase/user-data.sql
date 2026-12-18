-- MurcheiFit: armazenamento dos dados pessoais por conta.
-- Execute este arquivo uma única vez no SQL Editor do Supabase.

create table if not exists public.user_app_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_app_data enable row level security;

drop policy if exists "Usuário lê apenas os próprios dados do app" on public.user_app_data;
create policy "Usuário lê apenas os próprios dados do app"
  on public.user_app_data
  for select
  using (auth.uid() = user_id);

drop policy if exists "Usuário cria apenas os próprios dados do app" on public.user_app_data;
create policy "Usuário cria apenas os próprios dados do app"
  on public.user_app_data
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Usuário atualiza apenas os próprios dados do app" on public.user_app_data;
create policy "Usuário atualiza apenas os próprios dados do app"
  on public.user_app_data
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.user_app_data to authenticated;
