import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { errorResponse } from "@/lib/api-auth";
import { verifyCronSecret } from "@/lib/cron-auth";
import { isTaskDueForReset } from "@/lib/task-reset";

/**
 * Runs every 15 minutes (see .github/workflows/cron.yml) and, per household, un-checks any task
 * whose frequency boundary has been crossed since it was last reset — in
 * that household's own timezone. Idempotent: safe to run as often as the
 * cron actually fires.
 *
 * `last_reset_at` tracks "the period this task's bookkeeping is up to
 * date with", not "the last time it was visibly unchecked" — so it's
 * advanced for EVERY due task, checked or not. Otherwise an already-unchecked
 * task's last_reset_at goes stale, and the moment someone finally ticks it
 * the very next cron tick would see a huge gap since last_reset_at and
 * immediately (and wrongly) uncheck it again.
 */
export async function GET(request: Request) {
  try {
    verifyCronSecret(request);
    const admin = createAdminClient();
    const now = new Date();

    const { data: households, error: householdsError } = await admin
      .from("households")
      .select("id, rotation_start_date, timezone");
    if (householdsError) throw householdsError;

    let resetCount = 0;

    for (const household of households ?? []) {
      const { data: tasks, error: tasksError } = await admin
        .from("tasks")
        .select("id, frequency, interval_days, last_reset_at, checked")
        .eq("household_id", household.id);
      if (tasksError) throw tasksError;

      const due = (tasks ?? []).filter((task) =>
        isTaskDueForReset(task, household.rotation_start_date, household.timezone, now),
      );
      if (due.length === 0) continue;

      const dueIds = due.map((t) => t.id);
      const dueAndCheckedIds = due.filter((t) => t.checked).map((t) => t.id);

      const { error: bumpError } = await admin
        .from("tasks")
        .update({ last_reset_at: now.toISOString() })
        .in("id", dueIds);
      if (bumpError) throw bumpError;

      if (dueAndCheckedIds.length > 0) {
        const { error: uncheckError } = await admin
          .from("tasks")
          .update({ checked: false, checked_by: null, checked_at: null })
          .in("id", dueAndCheckedIds);
        if (uncheckError) throw uncheckError;
      }

      resetCount += dueAndCheckedIds.length;
    }

    return NextResponse.json({ ok: true, resetCount });
  } catch (err) {
    return errorResponse(err);
  }
}
