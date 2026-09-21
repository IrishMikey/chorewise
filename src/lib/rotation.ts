import { addDays, daysBetween, localDateKey, parseDateKey } from "./timezone";

/** Whole weeks elapsed between the rotation's start date and `now`, in the household's timezone. Can be negative if the start date is in the future. */
export function getAbsoluteWeekNumber(
  rotationStartDate: string,
  timeZone: string,
  now: Date,
): number {
  const start = parseDateKey(rotationStartDate);
  const today = localDateKey(now, timeZone);
  return Math.floor(daysBetween(today, start) / 7);
}

export function patternIndexForWeek(
  absoluteWeek: number,
  rotationLengthWeeks: number,
): number {
  return ((absoluteWeek % rotationLengthWeeks) + rotationLengthWeeks) % rotationLengthWeeks;
}

export function getCurrentPatternIndex(
  rotationStartDate: string,
  rotationLengthWeeks: number,
  timeZone: string,
  now: Date = new Date(),
): number {
  const absoluteWeek = getAbsoluteWeekNumber(rotationStartDate, timeZone, now);
  return patternIndexForWeek(absoluteWeek, rotationLengthWeeks);
}

export type RotationScheduleEntry = {
  /** Calendar date (UTC-midnight date-key) the week starts, in the household's local calendar. */
  weekStartDate: Date;
  patternIndex: number;
  isCurrent: boolean;
};

/** The current week plus `lookaheadCount` upcoming weeks, mapped to their pattern index. */
export function getRotationSchedule(
  rotationStartDate: string,
  rotationLengthWeeks: number,
  timeZone: string,
  now: Date = new Date(),
  lookaheadCount = 4,
): RotationScheduleEntry[] {
  const start = parseDateKey(rotationStartDate);
  const currentAbsoluteWeek = getAbsoluteWeekNumber(rotationStartDate, timeZone, now);

  return Array.from({ length: lookaheadCount + 1 }, (_, i) => {
    const absoluteWeek = currentAbsoluteWeek + i;
    return {
      weekStartDate: addDays(start, absoluteWeek * 7),
      patternIndex: patternIndexForWeek(absoluteWeek, rotationLengthWeeks),
      isCurrent: i === 0,
    };
  });
}
