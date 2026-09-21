import { daysBetween, localDateKey, mondayOf, parseDateKey } from "./timezone";
import type { Tables } from "./supabase/database.types";

type Task = Pick<Tables<"tasks">, "frequency" | "interval_days" | "last_reset_at">;

/**
 * Whether a task's checked state should be cleared, based on whether a
 * frequency boundary (in the household's local calendar) has been crossed
 * since it was last reset. Idempotent and cron-frequency agnostic: safe to
 * call as often or as rarely as the cron actually runs.
 */
export function isTaskDueForReset(
  task: Task,
  rotationStartDate: string,
  timeZone: string,
  now: Date = new Date(),
): boolean {
  const today = localDateKey(now, timeZone);
  const lastReset = localDateKey(new Date(task.last_reset_at), timeZone);

  switch (task.frequency) {
    case "daily":
      return daysBetween(today, lastReset) > 0;

    case "weekly":
      return daysBetween(mondayOf(today), mondayOf(lastReset)) > 0;

    case "monthly":
      return (
        today.getUTCFullYear() > lastReset.getUTCFullYear() ||
        (today.getUTCFullYear() === lastReset.getUTCFullYear() &&
          today.getUTCMonth() > lastReset.getUTCMonth())
      );

    case "every_n_days": {
      const n = task.interval_days ?? 1;
      const anchor = parseDateKey(rotationStartDate);
      const periodsSoFar = Math.floor(daysBetween(today, anchor) / n);
      const periodsAtLastReset = Math.floor(daysBetween(lastReset, anchor) / n);
      return periodsSoFar > periodsAtLastReset;
    }

    default:
      return false;
  }
}
