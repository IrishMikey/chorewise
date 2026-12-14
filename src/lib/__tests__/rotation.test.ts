import { describe, expect, it } from "vitest";
import {
  getAbsoluteWeekNumber,
  getCurrentPatternIndex,
  getRotationSchedule,
  patternIndexForWeek,
} from "../rotation";
import { formatDateKey } from "../timezone";

const TZ = "Europe/Dublin";
// 2026-01-05 is a Monday.
const START = "2026-01-05";

describe("patternIndexForWeek", () => {
  it("cycles through the rotation length", () => {
    expect([0, 1, 2, 3, 4, 5].map((w) => patternIndexForWeek(w, 3))).toEqual([0, 1, 2, 0, 1, 2]);
  });

  it("wraps negative weeks to a valid index", () => {
    expect(patternIndexForWeek(-1, 3)).toBe(2);
    expect(patternIndexForWeek(-3, 3)).toBe(0);
  });
});

describe("getAbsoluteWeekNumber", () => {
  it("is 0 for the whole first week and 1 from the next start day", () => {
    expect(getAbsoluteWeekNumber(START, TZ, new Date("2026-01-05T00:30:00Z"))).toBe(0);
    expect(getAbsoluteWeekNumber(START, TZ, new Date("2026-01-11T23:30:00Z"))).toBe(0);
    expect(getAbsoluteWeekNumber(START, TZ, new Date("2026-01-12T00:30:00Z"))).toBe(1);
  });

  it("is negative before the rotation starts", () => {
    expect(getAbsoluteWeekNumber(START, TZ, new Date("2026-01-04T12:00:00Z"))).toBe(-1);
  });

  it("uses the household's timezone, not UTC, to decide the day", () => {
    // 2026-01-11T23:30Z is still Sunday in UTC but already Monday 12 Jan in Auckland.
    const now = new Date("2026-01-11T23:30:00Z");
    expect(getAbsoluteWeekNumber(START, "UTC", now)).toBe(0);
    expect(getAbsoluteWeekNumber(START, "Pacific/Auckland", now)).toBe(1);
  });

  it("is not thrown off by a DST change", () => {
    // Ireland moves clocks forward on 2026-03-29. 2026-03-30 is week 12.
    expect(getAbsoluteWeekNumber(START, TZ, new Date("2026-03-30T00:30:00Z"))).toBe(12);
    expect(getAbsoluteWeekNumber(START, TZ, new Date("2026-03-29T22:30:00Z"))).toBe(11);
  });
});

describe("getCurrentPatternIndex", () => {
  it("returns whose week it is for a 2-week rota", () => {
    expect(getCurrentPatternIndex(START, 2, TZ, new Date("2026-01-07T12:00:00Z"))).toBe(0);
    expect(getCurrentPatternIndex(START, 2, TZ, new Date("2026-01-14T12:00:00Z"))).toBe(1);
    expect(getCurrentPatternIndex(START, 2, TZ, new Date("2026-01-21T12:00:00Z"))).toBe(0);
  });
});

describe("getRotationSchedule", () => {
  it("lists the current week and upcoming weeks with their pattern index", () => {
    const schedule = getRotationSchedule(START, 3, TZ, new Date("2026-01-14T12:00:00Z"), 3);
    expect(
      schedule.map((e) => [formatDateKey(e.weekStartDate), e.patternIndex, e.isCurrent]),
    ).toEqual([
      ["2026-01-12", 1, true],
      ["2026-01-19", 2, false],
      ["2026-01-26", 0, false],
      ["2026-02-02", 1, false],
    ]);
  });
});
