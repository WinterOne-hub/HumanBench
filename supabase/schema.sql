-- Run once in an empty Supabase project as the migration owner.
begin;
create table public.models (id text primary key);
insert into public.models (id) values
  ('claude-opus-4-7'), ('gpt-5-5'), ('gemini-3-1-pro'), ('deepseek-v4-pro'),
  ('kimi-k2-6'), ('qwen3-6-plus'), ('claude-sonnet-4-6'), ('gpt-5-4'),
  ('glm-5-1'), ('grok-4-1'), ('minimax-m2-7'), ('gemini-3-flash'),
  ('claude-opus-4-6'), ('deepseek-v4-flash'), ('gpt-5-3-codex'), ('doubao-seed-2-pro'),
  ('kimi-k2-5'), ('qwen3-5-plus'), ('mistral-large-3'), ('gemini-2-5-pro'),
  ('deepseek-v3-2'), ('llama-4-maverick'), ('gpt-5-mini'), ('glm-4-7');

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  model_id text not null references public.models,
  nickname text not null check (length(trim(nickname)) between 1 and 28),
  stars smallint not null check (stars between 1 and 5),
  scenario text not null check (scenario in ('code','writing','research','work','study','chat','creative','agent')),
  channel smallint not null check (channel between 0 and 2),
  duration smallint not null check (duration between 0 and 3),
  paid boolean not null,
  recommend boolean not null,
  body text not null default '' check (length(body)<=2000),
  updated_at timestamptz not null default now(),
  unique(user_id,model_id)
);
create index reviews_model_time on public.reviews (model_id,updated_at desc);
create table public.review_history (
  review_id uuid not null references public.reviews on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  snapshot jsonb not null,
  archived_at timestamptz not null default now()
);
create index history_user_time on public.review_history(user_id,archived_at desc);
create index history_review_id on public.review_history(review_id);

alter table public.models enable row level security;
alter table public.reviews enable row level security;
alter table public.review_history enable row level security;
revoke all on public.models, public.reviews, public.review_history from public, anon, authenticated;
grant select on public.models to anon, authenticated;
create policy model_catalog on public.models for select to anon,authenticated using (true);

grant select,delete on public.reviews to authenticated;
grant insert(user_id,model_id,nickname,stars,scenario,channel,duration,paid,recommend,body),
      update(user_id,model_id,nickname,stars,scenario,channel,duration,paid,recommend,body)
      on public.reviews to authenticated;
create policy own_reviews on public.reviews for all to authenticated
  using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
grant select on public.review_history to authenticated;
create policy own_history on public.review_history for select to authenticated
  using (user_id=(select auth.uid()));

create function public.archive_before_edit() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.model_id<>old.model_id or new.user_id<>old.user_id then
    raise exception 'The model and author cannot be changed';
  end if;
  insert into public.review_history (review_id,user_id,snapshot)
    values (old.id,old.user_id,to_jsonb(old)-'user_id');
  new.updated_at=now();
  return new;
end
$$;
revoke all on function public.archive_before_edit() from public, anon, authenticated;
create trigger archive_review before update on public.reviews
  for each row execute function public.archive_before_edit();

-- Read-only owner view deliberately projects only public fields. It never returns
-- auth IDs, email addresses or old revisions. The base tables remain owner-only.
create view public.review_feed with (security_barrier=true) as
select id,model_id,nickname,stars,scenario,channel,duration,paid,recommend,body,updated_at,
  coalesce(user_id=(select auth.uid()),false) as mine
from public.reviews;
revoke all on public.review_feed from public,anon,authenticated;
grant select on public.review_feed to anon, authenticated;
commit;
