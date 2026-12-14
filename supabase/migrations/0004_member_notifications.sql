-- Per-member notification preferences. Each member picks the hour (in the
-- household's timezone) and the weekdays (Monday=0) they get their chore
-- reminder, and whether they're pushed when someone else completes a chore.
-- Replaces the household-wide daily reminder; the households.daily_reminder_*
-- columns are left in place but no longer used.

alter table household_members
  add column reminder_enabled      boolean    not null default true,
  add column reminder_hour         smallint   not null default 12 check (reminder_hour between 0 and 23),
  add column reminder_days         smallint[] not null default '{0,1,2,3,4,5,6}'
    check (reminder_days <@ '{0,1,2,3,4,5,6}'::smallint[]),
  add column notify_on_completion  boolean    not null default true,
  add column last_reminder_at      timestamptz;
