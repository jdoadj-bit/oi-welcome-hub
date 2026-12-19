-- MurcheiFit: Comunidade (posts de resultados, curtidas, comentários,
-- denúncias e bloqueios). Execute DEPOIS de security-plans.sql.
-- Idempotente: pode ser executado mais de uma vez.
--
-- Regras de segurança:
-- - Somente usuários autenticados leem a comunidade (nada é público).
-- - Cada pessoa só cria, edita e apaga o próprio conteúdo.
-- - Contadores (curtidas/comentários) e ocultação só mudam pelo servidor.
-- - 3 denúncias distintas ocultam automaticamente o post/comentário.
-- - Quem você bloqueia deixa de aparecer para você.
-- - Limite de 10 posts por dia e 60 comentários por hora por pessoa.

-- ---------------------------------------------------------------------------
-- Perfil público na comunidade
-- ---------------------------------------------------------------------------
create table if not exists public.community_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  bio text check (bio is null or char_length(bio) <= 160),
  avatar_color text not null default '#a855f7' check (avatar_color ~ '^#[0-9a-fA-F]{6}$'),
  accepted_rules_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.community_profiles enable row level security;

drop policy if exists "Comunidade: perfis visíveis para usuários logados" on public.community_profiles;
create policy "Comunidade: perfis visíveis para usuários logados" on public.community_profiles
  for select to authenticated using (true);
drop policy if exists "Comunidade: criar o próprio perfil" on public.community_profiles;
create policy "Comunidade: criar o próprio perfil" on public.community_profiles
  for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Comunidade: editar o próprio perfil" on public.community_profiles;
create policy "Comunidade: editar o próprio perfil" on public.community_profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
grant select, insert, update on public.community_profiles to authenticated;

-- Plano de qualquer usuário (para exibir o selo ao lado do nome).
-- Lê subscriptions com privilégio do dono, mas devolve só o nome do plano.
create or replace function public.plan_for_user(uid uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((
    select s.plan from public.subscriptions s
    where s.user_id = uid and s.status in ('active','trialing')
      and (s.current_period_end is null or s.current_period_end > now())
    order by case s.plan when 'Ultra' then 3 when 'Pro' then 2 when 'Básico' then 1 else 0 end desc
    limit 1), 'Gratuito');
$$;
revoke all on function public.plan_for_user(uuid) from public, anon;
grant execute on function public.plan_for_user(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Bloqueios
-- ---------------------------------------------------------------------------
create table if not exists public.community_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.community_blocks enable row level security;
drop policy if exists "Comunidade: ver os próprios bloqueios" on public.community_blocks;
create policy "Comunidade: ver os próprios bloqueios" on public.community_blocks
  for select to authenticated using (auth.uid() = blocker_id);
drop policy if exists "Comunidade: bloquear" on public.community_blocks;
create policy "Comunidade: bloquear" on public.community_blocks
  for insert to authenticated with check (auth.uid() = blocker_id);
drop policy if exists "Comunidade: desbloquear" on public.community_blocks;
create policy "Comunidade: desbloquear" on public.community_blocks
  for delete to authenticated using (auth.uid() = blocker_id);
grant select, insert, delete on public.community_blocks to authenticated;

create or replace function public.is_blocked_by_me(author uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.community_blocks b where b.blocker_id = auth.uid() and b.blocked_id = author);
$$;
revoke all on function public.is_blocked_by_me(uuid) from public, anon;
grant execute on function public.is_blocked_by_me(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Posts
-- ---------------------------------------------------------------------------
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.community_profiles(id) on delete cascade,
  kind text not null default 'resultado' check (kind in ('resultado','treino','refeicao','conquista','motivacao')),
  body text not null default '' check (char_length(body) <= 600),
  image_path text check (image_path is null or char_length(image_path) <= 200),
  stats jsonb not null default '{}'::jsonb check (jsonb_typeof(stats) = 'object' and pg_column_size(stats) <= 2000),
  like_count integer not null default 0,
  comment_count integer not null default 0,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (char_length(body) > 0 or image_path is not null or stats <> '{}'::jsonb)
);
create index if not exists community_posts_created_idx on public.community_posts (created_at desc);
create index if not exists community_posts_author_idx on public.community_posts (author_id, created_at desc);
alter table public.community_posts enable row level security;

drop policy if exists "Comunidade: ler posts" on public.community_posts;
create policy "Comunidade: ler posts" on public.community_posts
  for select to authenticated
  using (auth.uid() = author_id or (not hidden and not public.is_blocked_by_me(author_id)));
drop policy if exists "Comunidade: publicar" on public.community_posts;
create policy "Comunidade: publicar" on public.community_posts
  for insert to authenticated
  with check (auth.uid() = author_id and hidden = false and like_count = 0 and comment_count = 0
    and (image_path is null or image_path like auth.uid()::text || '/%'));
drop policy if exists "Comunidade: editar o próprio post" on public.community_posts;
create policy "Comunidade: editar o próprio post" on public.community_posts
  for update to authenticated using (auth.uid() = author_id) with check (auth.uid() = author_id);
drop policy if exists "Comunidade: apagar o próprio post" on public.community_posts;
create policy "Comunidade: apagar o próprio post" on public.community_posts
  for delete to authenticated using (auth.uid() = author_id);
grant select, insert, update, delete on public.community_posts to authenticated;

-- Usuário só edita o texto; contadores, ocultação e imagem ficam protegidos.
create or replace function public.community_posts_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon','authenticated') then
    if tg_op = 'INSERT' then
      if (select count(*) from public.community_posts p
          where p.author_id = new.author_id and p.created_at > now() - interval '1 day') >= 10 then
        raise exception 'Limite de 10 publicações por dia atingido.' using errcode = '42501';
      end if;
    else
      if new.like_count is distinct from old.like_count or new.comment_count is distinct from old.comment_count
         or new.hidden is distinct from old.hidden or new.author_id is distinct from old.author_id
         or new.image_path is distinct from old.image_path or new.created_at is distinct from old.created_at then
        raise exception 'Somente o texto do post pode ser editado.' using errcode = '42501';
      end if;
      new.updated_at := now();
    end if;
  end if;
  return new;
end; $$;
drop trigger if exists community_posts_guard on public.community_posts;
create trigger community_posts_guard before insert or update on public.community_posts
  for each row execute procedure public.community_posts_guard();

-- ---------------------------------------------------------------------------
-- Curtidas
-- ---------------------------------------------------------------------------
create table if not exists public.community_likes (
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.community_likes enable row level security;
drop policy if exists "Comunidade: ver curtidas" on public.community_likes;
create policy "Comunidade: ver curtidas" on public.community_likes for select to authenticated using (true);
drop policy if exists "Comunidade: curtir" on public.community_likes;
create policy "Comunidade: curtir" on public.community_likes for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Comunidade: descurtir" on public.community_likes;
create policy "Comunidade: descurtir" on public.community_likes for delete to authenticated using (auth.uid() = user_id);
grant select, insert, delete on public.community_likes to authenticated;

create or replace function public.community_like_count()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.community_posts set like_count = like_count + 1 where id = new.post_id;
  else
    update public.community_posts set like_count = greatest(0, like_count - 1) where id = old.post_id;
  end if;
  return null;
end; $$;
drop trigger if exists community_like_count on public.community_likes;
create trigger community_like_count after insert or delete on public.community_likes
  for each row execute procedure public.community_like_count();

-- ---------------------------------------------------------------------------
-- Comentários
-- ---------------------------------------------------------------------------
create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.community_profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists community_comments_post_idx on public.community_comments (post_id, created_at);
alter table public.community_comments enable row level security;
drop policy if exists "Comunidade: ler comentários" on public.community_comments;
create policy "Comunidade: ler comentários" on public.community_comments for select to authenticated
  using (auth.uid() = author_id or (not hidden and not public.is_blocked_by_me(author_id)));
drop policy if exists "Comunidade: comentar" on public.community_comments;
create policy "Comunidade: comentar" on public.community_comments for insert to authenticated
  with check (auth.uid() = author_id and hidden = false);
drop policy if exists "Comunidade: apagar comentário" on public.community_comments;
create policy "Comunidade: apagar comentário" on public.community_comments for delete to authenticated
  using (auth.uid() = author_id
    or exists (select 1 from public.community_posts p where p.id = post_id and p.author_id = auth.uid()));
grant select, insert, delete on public.community_comments to authenticated;

create or replace function public.community_comment_count()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.community_comments c
        where c.author_id = new.author_id and c.created_at > now() - interval '1 hour') > 60 then
      raise exception 'Muitos comentários em pouco tempo. Tente mais tarde.' using errcode = '42501';
    end if;
    update public.community_posts set comment_count = comment_count + 1 where id = new.post_id;
  else
    update public.community_posts set comment_count = greatest(0, comment_count - 1) where id = old.post_id;
  end if;
  return null;
end; $$;
drop trigger if exists community_comment_count on public.community_comments;
create trigger community_comment_count after insert or delete on public.community_comments
  for each row execute procedure public.community_comment_count();

-- ---------------------------------------------------------------------------
-- Denúncias (moderação)
-- ---------------------------------------------------------------------------
create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid references public.community_posts(id) on delete cascade,
  comment_id uuid references public.community_comments(id) on delete cascade,
  reason text not null check (reason in ('spam','ofensivo','nudez','perigoso','outro')),
  details text check (details is null or char_length(details) <= 300),
  created_at timestamptz not null default now(),
  check ((post_id is not null) <> (comment_id is not null))
);
create unique index if not exists community_reports_post_uq on public.community_reports (reporter_id, post_id) where post_id is not null;
create unique index if not exists community_reports_comment_uq on public.community_reports (reporter_id, comment_id) where comment_id is not null;
alter table public.community_reports enable row level security;
drop policy if exists "Comunidade: denunciar" on public.community_reports;
create policy "Comunidade: denunciar" on public.community_reports for insert to authenticated
  with check (auth.uid() = reporter_id);
drop policy if exists "Comunidade: ver as próprias denúncias" on public.community_reports;
create policy "Comunidade: ver as próprias denúncias" on public.community_reports for select to authenticated
  using (auth.uid() = reporter_id);
grant select, insert on public.community_reports to authenticated;

create or replace function public.community_auto_hide()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.post_id is not null and (select count(distinct r.reporter_id) from public.community_reports r where r.post_id = new.post_id) >= 3 then
    update public.community_posts set hidden = true where id = new.post_id;
  end if;
  if new.comment_id is not null and (select count(distinct r.reporter_id) from public.community_reports r where r.comment_id = new.comment_id) >= 3 then
    update public.community_comments set hidden = true where id = new.comment_id;
  end if;
  return null;
end; $$;
drop trigger if exists community_auto_hide on public.community_reports;
create trigger community_auto_hide after insert on public.community_reports
  for each row execute procedure public.community_auto_hide();

-- ---------------------------------------------------------------------------
-- Feed: posts + autor + plano + se eu curti (respeita o RLS de quem consulta)
-- ---------------------------------------------------------------------------
drop view if exists public.community_feed;
create view public.community_feed with (security_invoker = true) as
  select p.id, p.author_id, p.kind, p.body, p.image_path, p.stats, p.like_count, p.comment_count,
         p.hidden, p.created_at, p.updated_at,
         pr.display_name as author_name, pr.avatar_color as author_color,
         public.plan_for_user(p.author_id) as author_plan,
         exists(select 1 from public.community_likes l where l.post_id = p.id and l.user_id = auth.uid()) as liked_by_me
  from public.community_posts p
  join public.community_profiles pr on pr.id = p.author_id;
grant select on public.community_feed to authenticated;

-- ---------------------------------------------------------------------------
-- Fotos (Supabase Storage): bucket privado, só para usuários logados.
-- Cada pessoa grava apenas na própria pasta: community/<user_id>/arquivo.jpg
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community', 'community', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "Comunidade: ver fotos" on storage.objects;
create policy "Comunidade: ver fotos" on storage.objects for select to authenticated
  using (bucket_id = 'community');
drop policy if exists "Comunidade: enviar foto na própria pasta" on storage.objects;
create policy "Comunidade: enviar foto na própria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'community' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Comunidade: apagar as próprias fotos" on storage.objects;
create policy "Comunidade: apagar as próprias fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'community' and (storage.foldername(name))[1] = auth.uid()::text);
