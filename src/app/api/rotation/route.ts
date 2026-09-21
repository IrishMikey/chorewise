import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireAdmin, requireUser } from "@/lib/api-auth";
import type { TablesUpdate } from "@/lib/supabase/database.types";

type WeekInput = { weekIndex: number; memberIds: string[] };

export async function PUT(request: Request) {
  try {
    const supabase = await createClient();
    const user = await requireUser(supabase);
    const body = await request.json().catch(() => null);

    const householdId = typeof body?.householdId === "string" ? body.householdId : "";
    const rotationLengthWeeks = Number(body?.rotationLengthWeeks);
    const rotationStartDate = typeof body?.rotationStartDate === "string" ? body.rotationStartDate : null;
    const weeks: WeekInput[] = Array.isArray(body?.weeks) ? body.weeks : [];

    if (!householdId || !Number.isInteger(rotationLengthWeeks) || rotationLengthWeeks < 1) {
      throw new ApiError(400, "householdId and a positive rotationLengthWeeks are required");
    }
    if (weeks.length !== rotationLengthWeeks) {
      throw new ApiError(400, "weeks must have exactly rotationLengthWeeks entries");
    }

    await requireAdmin(supabase, householdId, user.id);

    const admin = createAdminClient();

    const householdUpdate: Record<string, unknown> = { rotation_length_weeks: rotationLengthWeeks };
    if (rotationStartDate) householdUpdate.rotation_start_date = rotationStartDate;

    const { error: householdError } = await admin
      .from("households")
      .update(householdUpdate as TablesUpdate<"households">)
      .eq("id", householdId);
    if (householdError) throw new ApiError(500, householdError.message);

    const { error: deleteError } = await admin.from("rotation_weeks").delete().eq("household_id", householdId);
    if (deleteError) throw new ApiError(500, deleteError.message);

    const { error: insertError } = await admin.from("rotation_weeks").insert(
      weeks.map((w) => ({
        household_id: householdId,
        week_index: w.weekIndex,
        member_ids: w.memberIds,
      })),
    );
    if (insertError) throw new ApiError(500, insertError.message);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
