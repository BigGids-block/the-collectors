-- The Collectors: schema that mirrors data/stories.json, ready for Supabase later.
create table if not exists stories (
  id text primary key,
  title text not null,
  company text not null,
  year int not null,
  category text not null check (category in ('founder-origin','customer','campaign-brand','product-launch','community-movement','crypto-fintech','classic')),
  story_type text not null,
  region text not null default 'Global',
  industry text not null,
  hook text not null,
  story text not null,
  why text not null,
  proof jsonb,                         -- {text, url, verify} or null
  lesson text not null,
  mechanisms text[] not null default '{}',
  tags text[] not null default '{}',
  sources jsonb not null,              -- [{label, url}]
  featured boolean not null default false,
  status text not null default 'pending' check (status in ('published','pending','rejected')),
  submitted_at timestamptz,
  dedupe_key text not null unique      -- normalize(title)|normalize(company), same as src/lib/normalize.ts
);
create table if not exists mechanisms (slug text primary key, name text not null, plain text not null, template text not null);
alter table stories enable row level security;
create policy "public can read published" on stories for select using (status = 'published');
-- Writes happen from the server with the service-role key, never from the browser.
