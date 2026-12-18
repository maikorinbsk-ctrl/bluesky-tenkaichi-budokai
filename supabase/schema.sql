-- Supabase SQL Editorで全体を実行してください（既存テーブルにも対応するようIF NOT EXISTS/ALTERを使用）。
create extension if not exists pgcrypto;
create table if not exists public.participants (
 id uuid primary key default gen_random_uuid(), did text not null unique, handle text not null,
 display_name text, avatar_url text, image_url text, post_uri text, post_cid text,
 stats jsonb not null default '{"attack":3,"defense":3,"speed":3,"technique":3,"stamina":3,"spirit":3,"luck":3,"special":3}'::jsonb,
 special_move text, created_at timestamptz not null default now()
);
alter table public.participants add column if not exists post_cid text;
alter table public.participants add column if not exists special_move text;
alter table public.participants add column if not exists stats jsonb not null default '{"attack":3,"defense":3,"speed":3,"technique":3,"stamina":3,"spirit":3,"luck":3,"special":3}'::jsonb;
-- 旧版の7項目データには必殺技ステータスを追加（既存7項目が各3なら合計24）。
update public.participants set stats = jsonb_set(stats, '{special}', coalesce(stats->'special', '3'::jsonb), true) where not (stats ? 'special');
create table if not exists public.matches (
 id uuid primary key default gen_random_uuid(), participant_a uuid references public.participants(id), participant_b uuid references public.participants(id), winner_id uuid references public.participants(id),
 score_a integer not null default 0, score_b integer not null default 0, mode text not null default '1v1', rules_version text not null default 'v2', played_on date not null default (now() at time zone 'Asia/Tokyo')::date,
 details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
alter table public.matches add column if not exists details jsonb not null default '{}'::jsonb;
alter table public.matches add column if not exists rules_version text not null default 'v2';
create table if not exists public.tournaments (
 id uuid primary key default gen_random_uuid(), organizer_id text not null, title text not null default 'ブルスカ天下一武道会', champion_id uuid references public.participants(id), participant_ids uuid[] not null default '{}', results jsonb not null default '{}'::jsonb, opened_at timestamptz not null default now(), closed_at timestamptz
);
alter table public.tournaments add column if not exists results jsonb not null default '{}'::jsonb;
alter table public.tournaments add column if not exists closed_at timestamptz;

alter table public.participants enable row level security; alter table public.matches enable row level security; alter table public.tournaments enable row level security;
drop policy if exists "public read participants" on public.participants;
create policy "public read participants" on public.participants for select to anon, authenticated using (true);
drop policy if exists "public read matches" on public.matches;
create policy "public read matches" on public.matches for select to anon, authenticated using (true);
drop policy if exists "public read tournaments" on public.tournaments;
create policy "public read tournaments" on public.tournaments for select to anon, authenticated using (true);
-- 書き込みはEdge Functionだけがservice role keyで実施。ブラウザーに秘密鍵を置かない。
insert into storage.buckets (id,name,public) values ('participant-images','participant-images',true) on conflict (id) do update set public=true;
drop policy if exists "public read participant images" on storage.objects;
create policy "public read participant images" on storage.objects for select to anon, authenticated using (bucket_id='participant-images');
