begin;
alter table public.models add column metadata jsonb;
insert into public.models(id) values ('kimi-k3-2-flash'),
('hy4-1-flash'),
('gpt-6-2-cyber'),
('claude-opus-5-6'),
('claude-sonnet-5-6'),
('muse-glimmer-1-5'),
('gemini-helium'),
('mistral-5-flash'),
('mistral-5-nano'),
('deepseek-v4-1-flash-1214'),
('gpt-6-3-astra'),
('muse-ember-1-1'),
('qwen4-35b-a3b'),
('minimax-m4'),
('glm-5-4'),
('mimo-v2-6-flash-mopd'),
('pixtral-large-2502'),
('gemini-4-neon'),
('gpt-6-2-astra-pro'),
('gpt-6-2-astra'),
('gpt-6-2-sol-pro'),
('gpt-6-2-sol'),
('hy4-flash'),
('qwen4-max'),
('gemini-4-hydrogen'),
('ernie-5-5-flash-preview'),
('ernie-light-dt-1-0-intl'),
('gemini-4-carbon'),
('claude-fable-5-2'),
('muse-ember'),
('claude-mythos-5-2'),
('hy4'),
('glm-5-3-flashx-legal'),
('gpt-5-6-cyber'),
('claude-mythos-5'),
('claude-mythos-5-1'),
('gpt-6-1-terra-pro'),
('gpt-6-1-terra'),
('kimi-k3-1-pro'),
('minimax-m3-1-flash'),
('deepseek-v4-1-flash-1017'),
('muse-spark-open'),
('gemini-4-argon'),
('muse-wonder'),
('claude-haiku-5-5'),
('mistral-large-4-0'),
('gpt-6-1-sol-pro'),
('gpt-6-1-sol'),
('claude-sonnet-5-5'),
('glm-5-3-prime'),
('qwen3-8-max-prime'),
('gpt-6-luna-pro'),
('gpt-6-luna'),
('gpt-6-sol-pro'),
('gpt-6-sol'),
('claude-opus-5-5'),
('mimo-v2-6-pro-ultraspeed'),
('mimo-v2-6-flash'),
('mimo-v2-6-pro'),
('grok-4-7'),
('qwen3-8-omni-flash'),
('glm-5-3-flashx'),
('deepseek-v4-1-flash'),
('gpt-6-astra'),
('gpt-6-astra-pro'),
('qwen3-8-max-0902'),
('muse-spark-1-3'),
('gemini-3-8-flash'),
('claude-fable-5-1') on conflict do nothing;
create table public.final_scores(
 model_id text primary key references public.models,
 label text not null, source text not null check(source like 'https://%'),
 retired date not null check(retired<=current_date), votes int not null,score numeric(3,1)
);
alter table public.final_scores enable row level security;
revoke all on public.final_scores from public,anon,authenticated;
grant select on public.final_scores to anon,authenticated;
create policy archive_read on public.final_scores for select using(true);
-- Owner-only action. Snapshot before disabling edits. Deletes remain possible.
create function public.retire(id_to_freeze text, display_name text, cutoff date, announcement text)
returns void language plpgsql set search_path='' as $$
begin
 lock table public.reviews in share row exclusive mode;
 insert into public.final_scores
 select id_to_freeze,display_name,announcement,cutoff,count(*),round(avg(stars*2),1)
 from (
   select distinct on (id) id,stars from (
     select id,stars,updated_at from public.reviews where model_id=id_to_freeze
     union all
     select h.review_id,(h.snapshot->>'stars')::int,(h.snapshot->>'updated_at')::timestamptz
     from public.review_history h where h.snapshot->>'model_id'=id_to_freeze
   ) versions where updated_at < (cutoff::timestamp at time zone 'UTC')
   order by id,updated_at desc
 ) last_vote;
end
$$;
revoke all on function public.retire(text,text,date,text) from public,anon,authenticated;
create policy active_only on public.reviews as restrictive for insert with check
(not exists(select from public.final_scores f where f.model_id=reviews.model_id));
create policy edits_active_only on public.reviews as restrictive for update using
(not exists(select from public.final_scores f where f.model_id=reviews.model_id));
insert into public.models(id) values ('claude-sonnet-4-5'),('claude-opus-4-1'),('claude-sonnet-3-7');
select public.retire(id,label,dt::date,'https://platform.claude.com/docs/en/about-claude/model-deprecations')
from (values ('claude-sonnet-4-5','Claude Sonnet 4.5','2026-11-30'),('claude-opus-4-1','Claude Opus 4.1','2026-08-05'),('claude-sonnet-3-7','Claude Sonnet 3.7','2026-02-19')) t(id,label,dt);
commit;
