import { daysBetween, getLocalParts, localDateKey, minutesOfDay, mondayOf, parseTimeToMinutes } from "./timezone";
import type { Tables } from "./supabase/database.types";

type Household = Pick<
  Tables<"households">,
  | "timezone"
  | "daily_reminder_enabled"
  | "daily_reminder_time"
  | "last_daily_reminder_at"
  | "weekly_reminder_enabled"
  | "weekly_reminder_day"
  | "weekly_reminder_time"
  | "last_weekly_reminder_at"
  | "monthly_reminder_enabled"
  | "monthly_reminder_day"
  | "monthly_reminder_time"
  | "last_monthly_reminder_at"
>;

/**
 * Each check is a "have we entered the reminder window today/this
 * week/this month, and not sent yet" test — correct regardless of exactly
 * how often the cron actually runs, as long as it runs at least once
 * during the window before it closes.
 */
export function isDailyReminderDue(household: Household, now: Date = new Date()): boolean {
  if (!household.daily_reminder_enabled) return false;

  const parts = getLocalParts(now, household.timezone);
  if (minutesOfDay(parts.hours, parts.minutes) < parseTimeToMinutes(household.daily_reminder_time)) {
    return false;
  }

  const today = localDateKey(now, household.timezone);
  const lastSent = household.last_daily_reminder_at
    ? localDateKey(new Date(household.last_daily_reminder_at), household.timezone)
    : null;

  return !lastSent || daysBetween(today, lastSent) > 0;
}

export function isWeeklyReminderDue(household: Household, now: Date = new Date()): boolean {
  if (!household.weekly_reminder_enabled) return false;

  const parts = getLocalParts(now, household.timezone);
  if (parts.weekday !== household.weekly_reminder_day) return false;
  if (minutesOfDay(parts.hours, parts.minutes) < parseTimeToMinutes(household.weekly_reminder_time)) {
    return false;
  }

  const thisMonday = mondayOf(localDateKey(now, household.timezone));
  const lastSentMonday = household.last_weekly_reminder_at
    ? mondayOf(localDateKey(new Date(household.last_weekly_reminder_at), household.timezone))
    : null;

  return !lastSentMonday || daysBetween(thisMonday, lastSentMonday) > 0;
}

export function isMonthlyReminderDue(household: Household, now: Date = new Date()): boolean {
  if (!household.monthly_reminder_enabled) return false;

  const parts = getLocalParts(now, household.timezone);
  if (parts.day !== household.monthly_reminder_day) return false;
  if (minutesOfDay(parts.hours, parts.minutes) < parseTimeToMinutes(household.monthly_reminder_time)) {
    return false;
  }

  const lastSent = household.last_monthly_reminder_at
    ? getLocalParts(new Date(household.last_monthly_reminder_at), household.timezone)
    : null;

  return !lastSent || lastSent.year !== parts.year || lastSent.month !== parts.month;
}

type MemberReminder = Pick<
  Tables<"household_members">,
  "reminder_enabled" | "reminder_hour" | "reminder_days" | "last_reminder_at"
>;

/**
 * A member's own chore reminder: due once the household's local clock has
 * reached their chosen hour, on one of their chosen weekdays (Monday=0),
 * and not already sent that local day. The cron runs hourly, so a late run
 * still sends the same day.
 */
export function isMemberReminderDue(member: MemberReminder, timezone: string, now: Date = new Date()): boolean {
  if (!member.reminder_enabled) return false;

  const parts = getLocalParts(now, timezone);
  if (!member.reminder_days.includes(parts.weekday)) return false;
  if (parts.hours < member.reminder_hour) return false;

  const today = localDateKey(now, timezone);
  const lastSent = member.last_reminder_at ? localDateKey(new Date(member.last_reminder_at), timezone) : null;

  return !lastSent || daysBetween(today, lastSent) > 0;
}
