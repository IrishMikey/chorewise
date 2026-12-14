import { describe, expect, it } from "vitest";
import { isTaskDueForReset } from "../task-reset";

const TZ = "Europe/Dublin";
const START = "2026-01-05"; // Monday

type Frequency = "daily" | "weekly" | "monthly" | "every_n_days";
const task = (frequency: Frequency, last_reset_at: string, interval_days: number | null = null) => ({
  frequency,
  last_reset_at,
  interval_days,
});
const due = (t: ReturnType<typeof task>, now: string, tz = TZ) =>
  isTaskDueForReset(t, START, tz, new Date(now));

describe("isTaskDueForReset", () => {
  describe("daily", () => {
    it("is not due again on the same local day", () => {
      expect(due(task("daily", "2026-06-10T00:05:00Z"), "2026-06-10T21:00:00Z")).toBe(false);
    });
    it("is due once the local day rolls over", () => {
      // 23:30 UTC on 10 June is 00:30 on 11 June in Dublin (IST, UTC+1).
      expect(due(task("daily", "2026-06-10T08:00:00Z"), "2026-06-10T23:30:00Z")).toBe(true);
      expect(due(task("daily", "2026-06-10T08:00:00Z"), "2026-06-10T23:30:00Z", "UTC")).toBe(false);
    });
  });

  describe("weekly", () => {
    it("is not due within the same Monday-Sunday week", () => {
      expect(due(task("weekly", "2026-06-08T09:00:00Z"), "2026-06-14T20:00:00Z")).toBe(false);
    });
    it("is due from the following Monday", () => {
      expect(due(task("weekly", "2026-06-14T20:00:00Z"), "2026-06-15T09:00:00Z")).toBe(true);
    });
  });

  describe("monthly", () => {
    it("is not due within the same month", () => {
      expect(due(task("monthly", "2026-06-01T09:00:00Z"), "2026-06-29T09:00:00Z")).toBe(false);
    });
    it("is due in the next month and across a year boundary", () => {
      expect(due(task("monthly", "2026-06-29T09:00:00Z"), "2026-07-01T09:00:00Z")).toBe(true);
      expect(due(task("monthly", "2026-12-20T09:00:00Z"), "2027-01-02T09:00:00Z")).toBe(true);
    });
  });

  describe("every_n_days", () => {
    // Periods of 3 days anchored on the rotation start: 5-7 Jan, 8-10 Jan, ...
    it("is not due within the same period", () => {
      expect(due(task("every_n_days", "2026-01-08T09:00:00Z", 3), "2026-01-10T20:00:00Z")).toBe(false);
    });
    it("is due once the next period starts", () => {
      expect(due(task("every_n_days", "2026-01-10T09:00:00Z", 3), "2026-01-11T09:00:00Z")).toBe(true);
    });
    it("treats a missing interval as daily", () => {
      expect(due(task("every_n_days", "2026-01-10T09:00:00Z"), "2026-01-11T09:00:00Z")).toBe(true);
    });
  });

  it("is idempotent: a just-reset task is not due again", () => {
    const now = "2026-06-15T09:00:00Z";
    for (const f of ["daily", "weekly", "monthly", "every_n_days"] as const) {
      expect(due(task(f, now, 2), now)).toBe(false);
    }
  });
});
