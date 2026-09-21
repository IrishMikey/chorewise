-- Per-household reminder scheduling. Day-of-week uses the same Monday=0
-- convention as the rotation logic. last_*_reminder_at dedupes sends across
-- cron invocations within the same local day/week/month.

alter table households
  add column daily_reminder_enabled   boolean  not null default true,
  add column daily_reminder_time      time     not null default '19:00',
  add column weekly_reminder_enabled  boolean  not null default true,
  add column weekly_reminder_day      smallint not null default 6 check (weekly_reminder_day between 0 and 6),
  add column weekly_reminder_time     time     not null default '18:00',
  add column monthly_reminder_enabled boolean  not null default true,
  add column monthly_reminder_day     smallint not null default 1 check (monthly_reminder_day between 1 and 28),
  add column monthly_reminder_time    time     not null default '10:00',
  add column last_daily_reminder_at   timestamptz,
  add column last_weekly_reminder_at  timestamptz,
  add column last_monthly_reminder_at timestamptz;
