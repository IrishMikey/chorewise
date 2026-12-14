import { describe, expect, it } from "vitest";
import { isDailyReminderDue, isMemberReminderDue, isMonthlyReminderDue, isWeeklyReminderDue } from "../reminders";

const base = {
  timezone: "Europe/Dublin",
  daily_reminder_enabled: true,
  daily_reminder_time: "18:00",
  last_daily_reminder_at: null as string | null,
  weekly_reminder_enabled: true,
  weekly_reminder_day: 0, // Monday
  weekly_reminder_time: "09:00",
  last_weekly_reminder_at: null as string | null,
  monthly_reminder_enabled: true,
  monthly_reminder_day: 1,
  monthly_reminder_time: "09:00",
  last_monthly_reminder_at: null as string | null,
};

// Dublin is UTC+1 in June. 2026-06-15 is a Monday.
const at = (iso: string) => new Date(iso);

describe("isDailyReminderDue", () => {
  it("waits until the local reminder time", () => {
    expect(isDailyReminderDue(base, at("2026-06-15T16:59:00Z"))).toBe(false);
    expect(isDailyReminderDue(base, at("2026-06-15T17:00:00Z"))).toBe(true);
  });
  it("sends only once per local day", () => {
    const h = { ...base, last_daily_reminder_at: "2026-06-15T17:00:00Z" };
    expect(isDailyReminderDue(h, at("2026-06-15T20:00:00Z"))).toBe(false);
    expect(isDailyReminderDue(h, at("2026-06-16T17:15:00Z"))).toBe(true);
  });
  it("does nothing when disabled", () => {
    expect(isDailyReminderDue({ ...base, daily_reminder_enabled: false }, at("2026-06-15T20:00:00Z"))).toBe(false);
  });
});

describe("isWeeklyReminderDue", () => {
  it("fires on the configured weekday after the time", () => {
    expect(isWeeklyReminderDue(base, at("2026-06-15T07:59:00Z"))).toBe(false);
    expect(isWeeklyReminderDue(base, at("2026-06-15T08:00:00Z"))).toBe(true);
    expect(isWeeklyReminderDue(base, at("2026-06-16T08:00:00Z"))).toBe(false);
  });
  it("sends only once per week", () => {
    const h = { ...base, last_weekly_reminder_at: "2026-06-15T08:00:00Z" };
    expect(isWeeklyReminderDue(h, at("2026-06-15T12:00:00Z"))).toBe(false);
    expect(isWeeklyReminderDue(h, at("2026-06-22T08:00:00Z"))).toBe(true);
  });
});

describe("isMonthlyReminderDue", () => {
  it("fires on the configured day of the month after the time", () => {
    expect(isMonthlyReminderDue(base, at("2026-07-01T07:00:00Z"))).toBe(false);
    expect(isMonthlyReminderDue(base, at("2026-07-01T08:00:00Z"))).toBe(true);
    expect(isMonthlyReminderDue(base, at("2026-07-02T08:00:00Z"))).toBe(false);
  });
  it("sends only once per month", () => {
    const h = { ...base, last_monthly_reminder_at: "2026-07-01T08:00:00Z" };
    expect(isMonthlyReminderDue(h, at("2026-07-01T12:00:00Z"))).toBe(false);
    expect(isMonthlyReminderDue(h, at("2026-08-01T08:00:00Z"))).toBe(true);
  });
});

describe("isMemberReminderDue", () => {
  const member = {
    reminder_enabled: true,
    reminder_hour: 12,
    reminder_days: [0, 1, 2, 3, 4, 5, 6],
    last_reminder_at: null as string | null,
  };
  const tz = "Europe/Dublin";

  it("waits until the chosen local hour (default midday)", () => {
    expect(isMemberReminderDue(member, tz, at("2026-06-15T10:59:00Z"))).toBe(false);
    expect(isMemberReminderDue(member, tz, at("2026-06-15T11:00:00Z"))).toBe(true);
  });
  it("still sends later the same day if the hourly run was late", () => {
    expect(isMemberReminderDue(member, tz, at("2026-06-15T15:30:00Z"))).toBe(true);
  });
  it("sends only once per local day", () => {
    const m = { ...member, last_reminder_at: "2026-06-15T11:05:00Z" };
    expect(isMemberReminderDue(m, tz, at("2026-06-15T20:00:00Z"))).toBe(false);
    expect(isMemberReminderDue(m, tz, at("2026-06-16T11:00:00Z"))).toBe(true);
  });
  it("only fires on chosen weekdays", () => {
    const weekdays = { ...member, reminder_days: [1, 2, 3, 4] }; // Tue-Fri
    expect(isMemberReminderDue(weekdays, tz, at("2026-06-15T12:00:00Z"))).toBe(false); // Monday
    expect(isMemberReminderDue(weekdays, tz, at("2026-06-16T12:00:00Z"))).toBe(true); // Tuesday
  });
  it("does nothing when turned off", () => {
    expect(isMemberReminderDue({ ...member, reminder_enabled: false }, tz, at("2026-06-15T20:00:00Z"))).toBe(false);
  });
});
