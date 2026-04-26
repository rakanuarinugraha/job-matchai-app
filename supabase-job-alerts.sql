create table if not exists job_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_title text not null,
  location text,
  is_remote boolean not null default true,
  frequency text not null check (frequency in ('daily', 'weekly')),
  email text not null,
  min_match_score integer not null default 70 check (min_match_score between 0 and 100),
  is_active boolean not null default true,
  last_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_job_alerts_user_id on job_alerts(user_id);
create index if not exists idx_job_alerts_active on job_alerts(is_active) where is_active = true;

alter table job_alerts enable row level security;

drop policy if exists "Users can manage own job alerts" on job_alerts;
create policy "Users can manage own job alerts"
on job_alerts
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
