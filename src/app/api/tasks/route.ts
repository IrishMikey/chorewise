import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireAdmin, requireUser } from "@/lib/api-auth";

const FREQUENCIES = ["daily", "every_n_days", "weekly", "monthly"] as const;

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const user = await requireUser(supabase);
    const body = await request.json().catch(() => null);

    const householdId = typeof body?.householdId === "string" ? body.householdId : "";
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const frequency = body?.frequency;
    const intervalDays = typeof body?.intervalDays === "number" ? body.intervalDays : null;

    if (!householdId || !name || !FREQUENCIES.includes(frequency)) {
      throw new ApiError(400, "householdId, name and a valid frequency are required");
    }
    if (frequency === "every_n_days" && (!intervalDays || intervalDays < 1)) {
      throw new ApiError(400, "intervalDays must be a positive number for every_n_days tasks");
    }

    await requireAdmin(supabase, householdId, user.id);

    const admin = createAdminClient();
    const { count } = await admin
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("household_id", householdId)
      .eq("frequency", frequency);

    const { data, error } = await admin
      .from("tasks")
      .insert({
        household_id: householdId,
        name,
        frequency,
        interval_days: frequency === "every_n_days" ? intervalDays : null,
        sort_order: count ?? 0,
      })
      .select()
      .single();

    if (error) throw new ApiError(500, error.message);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
