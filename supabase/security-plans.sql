-- MurcheiFit: segurança dos planos e assinaturas.
-- Execute no SQL Editor do Supabase DEPOIS de schema.sql e user-data.sql.
-- Pode ser executado mais de uma vez (idempotente).
--
-- Objetivos:
-- 1. O usuário não consegue alterar o próprio plano pelo aplicativo.
-- 2. As assinaturas ficam numa tabela que só o servidor (service_role,
--    usado por Edge Functions/webhooks de pagamento) pode gravar.
-- 3. O aplicativo consulta o plano vigente pela função get_my_plan().

-- ---------------------------------------------------------------------------
-- 1. Proteção da coluna profiles.plan
-- ---------------------------------------------------------------------------

-- Ao criar o próprio perfil, o usuário só pode usar o plano Gratuito.
drop policy if exists "Usuário pode criar o próprio perfil" on public.profiles;
create policy "Usuário pode criar o próprio perfil"
  on public.profiles for insert
  with check (auth.uid() = id and plan = 'Gratuito');

-- Impede que usuários comuns (anon/authenticated) mudem o plano via API.
-- O service_role e o próprio banco (funções internas) continuam podendo.
create or replace function public.prevent_client_plan_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.plan is distinct from old.plan
     and current_user in ('anon', 'authenticated') then
    raise exception 'O plano só pode ser alterado pelo servidor.'
      using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_prevent_client_plan_change on public.profiles;
create trigger profiles_prevent_client_plan_change
  before update on public.profiles
  for each row execute procedure public.prevent_client_plan_change();

-- ---------------------------------------------------------------------------
-- 2. Assinaturas (gravadas somente pelo servidor)
-- ---------------------------------------------------------------------------

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('Básico', 'Pro', 'Ultra')),
  billing_cycle text not null check (billing_cycle in ('Mensal', 'Semestral', 'Anual')),
  status text not null check (status in ('active', 'trialing', 'past_due', 'canceled', 'expired')),
  provider text not null check (provider in ('google_play', 'stripe', 'mercado_pago', 'asaas', 'manual')),
  provider_reference text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_reference)
);

create index if not exists subscriptions_user_id_idx on public.subscriptions (user_id);

alter table public.subscriptions enable row level security;

-- O usuário pode apenas LER as próprias assinaturas.
drop policy if exists "Usuário lê apenas as próprias assinaturas" on public.subscriptions;
create policy "Usuário lê apenas as próprias assinaturas"
  on public.subscriptions for select
  to authenticated
  using (auth.uid() = user_id);

-- Nenhuma policy de insert/update/delete: clientes não gravam.
-- Remove também os privilégios de escrita concedidos por padrão.
revoke insert, update, delete on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Plano vigente do usuário autenticado
-- ---------------------------------------------------------------------------
-- Retorna o maior plano com assinatura ativa e não vencida; caso contrário,
-- 'Gratuito'. O aplicativo nunca deve confiar em plano salvo no navegador.

create or replace function public.get_my_plan()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select s.plan
      from public.subscriptions s
      where s.user_id = auth.uid()
        and s.status in ('active', 'trialing')
        and (s.current_period_end is null or s.current_period_end > now())
      order by case s.plan when 'Ultra' then 3 when 'Pro' then 2 when 'Básico' then 1 else 0 end desc
      limit 1
    ),
    'Gratuito'
  );
$$;

revoke all on function public.get_my_plan() from public, anon;
grant execute on function public.get_my_plan() to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Exclusão de dados pessoais
-- ---------------------------------------------------------------------------
-- profiles, user_app_data e subscriptions usam "on delete cascade" em
-- auth.users: ao excluir o usuário (Edge Function delete-account), todos os
-- registros dele são removidos automaticamente. Também permite que o
-- próprio usuário apague seus dados do app sem excluir a conta:

drop policy if exists "Usuário exclui apenas os próprios dados do app" on public.user_app_data;
create policy "Usuário exclui apenas os próprios dados do app"
  on public.user_app_data for delete
  to authenticated
  using (auth.uid() = user_id);

grant delete on public.user_app_data to authenticated;
