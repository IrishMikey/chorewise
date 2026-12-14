import { describe, expect, it } from "vitest";
import { isDailyReminderDue, isMonthlyReminderDue, isWeeklyReminderDue } from "../reminders";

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
