import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireMembership, requireUser } from "@/lib/api-auth";
import type { TablesUpdate } from "@/lib/supabase/database.types";

/** Updates the caller's own notification preferences in one household. */
export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const user = await requireUser(supabase);

    const body = await request.json().catch(() => null);
    if (typeof body?.householdId !== "string") throw new ApiError(400, "householdId is required");
    const member = await requireMembership(supabase, body.householdId, user.id);

    const update: TablesUpdate<"household_members"> = {};
    if (typeof body.reminderEnabled === "boolean") update.reminder_enabled = body.reminderEnabled;
    if (typeof body.notifyOnCompletion === "boolean") update.notify_on_completion = body.notifyOnCompletion;
    if (body.reminderHour !== undefined) {
      const hour = body.reminderHour;
      if (!Number.isInteger(hour) || hour < 0 || hour > 23) throw new ApiError(400, "reminderHour must be 0-23");
      update.reminder_hour = hour;
    }
    if (body.reminderDays !== undefined) {
      const days = body.reminderDays;
      if (!Array.isArray(days) || !days.every((d: unknown) => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6)) {
        throw new ApiError(400, "reminderDays must be weekdays 0-6 (Monday=0)");
      }
      update.reminder_days = [...new Set(days as number[])].sort();
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("household_members")
      .update(update)
      .eq("id", member.id)
      .select()
      .single();
    if (error) throw new ApiError(500, error.message);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
