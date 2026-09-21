import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireAdmin, requireUser } from "@/lib/api-auth";
import type { TablesUpdate } from "@/lib/supabase/database.types";

const STRING_FIELDS = ["name", "timezone", "sharedSpaceNote", "dailyReminderTime", "weeklyReminderTime", "monthlyReminderTime"] as const;
const FIELD_MAP: Record<(typeof STRING_FIELDS)[number], string> = {
  name: "name",
  timezone: "timezone",
  sharedSpaceNote: "shared_space_note",
  dailyReminderTime: "daily_reminder_time",
  weeklyReminderTime: "weekly_reminder_time",
  monthlyReminderTime: "monthly_reminder_time",
};
const BOOL_FIELDS = ["dailyReminderEnabled", "weeklyReminderEnabled", "monthlyReminderEnabled"] as const;
const BOOL_FIELD_MAP: Record<(typeof BOOL_FIELDS)[number], string> = {
  dailyReminderEnabled: "daily_reminder_enabled",
  weeklyReminderEnabled: "weekly_reminder_enabled",
  monthlyReminderEnabled: "monthly_reminder_enabled",
};
const NUMBER_FIELDS = ["weeklyReminderDay", "monthlyReminderDay"] as const;
const NUMBER_FIELD_MAP: Record<(typeof NUMBER_FIELDS)[number], string> = {
  weeklyReminderDay: "weekly_reminder_day",
  monthlyReminderDay: "monthly_reminder_day",
};

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const user = await requireUser(supabase);
    const body = await request.json().catch(() => null);

    const householdId = typeof body?.householdId === "string" ? body.householdId : "";
    if (!householdId) throw new ApiError(400, "householdId is required");

    await requireAdmin(supabase, householdId, user.id);

    const update: Record<string, unknown> = {};
    for (const field of STRING_FIELDS) {
      if (typeof body?.[field] === "string") update[FIELD_MAP[field]] = body[field].trim();
    }
    for (const field of BOOL_FIELDS) {
      if (typeof body?.[field] === "boolean") update[BOOL_FIELD_MAP[field]] = body[field];
    }
    for (const field of NUMBER_FIELDS) {
      if (typeof body?.[field] === "number") update[NUMBER_FIELD_MAP[field]] = body[field];
    }

    if (Object.keys(update).length === 0) {
      throw new ApiError(400, "No valid fields to update");
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("households")
      .update(update as TablesUpdate<"households">)
      .eq("id", householdId)
      .select()
      .single();
    if (error) throw new ApiError(500, error.message);

    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
