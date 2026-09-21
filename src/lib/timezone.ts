/**
 * All "day/week/month boundary" logic in this app is anchored to a
 * household's configured IANA timezone, not the server's UTC clock. These
 * helpers convert an instant to the calendar date it falls on in a given
 * timezone, using the native Intl API so we don't need a date-tz library.
 */

const WEEKDAY_INDEX: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

export type LocalDateParts = {
  year: number;
  month: number; // 1-12
  day: number;
  weekday: number; // 0=Mon .. 6=Sun
  hours: number;
  minutes: number;
};

export function getLocalParts(date: Date, timeZone: string): LocalDateParts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = fmt.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";

  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    weekday: WEEKDAY_INDEX[get("weekday")] ?? 0,
    hours: Number(get("hour")),
    minutes: Number(get("minute")),
  };
}

/** Calendar date (in `timeZone`) represented as a UTC-midnight Date, so plain date arithmetic works. */
export function localDateKey(date: Date, timeZone: string): Date {
  const { year, month, day } = getLocalParts(date, timeZone);
  return new Date(Date.UTC(year, month - 1, day));
}

/** Parses a 'YYYY-MM-DD' column value as a date-key (UTC midnight), no timezone conversion. */
export function parseDateKey(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Date-keys are UTC-midnight instants representing a calendar date. Passing
 * one straight to a formatting library (date-fns, Intl without an explicit
 * timeZone) is a bug: those read local getters, so a viewer west of UTC
 * would see the previous day. Convert to a Date at local midnight for the
 * same Y/M/D first, so local-getter-based formatting shows the right date
 * regardless of the viewer's own timezone offset.
 */
export function toLocalDisplayDate(dateKey: Date): Date {
  return new Date(dateKey.getUTCFullYear(), dateKey.getUTCMonth(), dateKey.getUTCDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

/** Whole days between two date-keys (a - b). */
export function daysBetween(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / 86_400_000);
}

/** Monday date-key of the week containing a date-key (UTC-midnight calendar date). */
export function mondayOf(dateKey: Date): Date {
  const weekdaySun0 = dateKey.getUTCDay(); // 0=Sun .. 6=Sat
  const weekdayMon0 = (weekdaySun0 + 6) % 7; // 0=Mon .. 6=Sun
  return addDays(dateKey, -weekdayMon0);
}

export function minutesOfDay(hours: number, minutes: number): number {
  return hours * 60 + minutes;
}

export function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
