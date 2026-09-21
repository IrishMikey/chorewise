import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireMembership, requireUser } from "@/lib/api-auth";

/** The shared-space note is editable by any member, not just the admin. */
export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const user = await requireUser(supabase);
    const body = await request.json().catch(() => null);

    const householdId = typeof body?.householdId === "string" ? body.householdId : "";
    const note = typeof body?.note === "string" ? body.note.trim() : "";
    if (!householdId || !note) throw new ApiError(400, "householdId and note are required");

    await requireMembership(supabase, householdId, user.id);

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("households")
      .update({ shared_space_note: note })
      .eq("id", householdId)
      .select()
      .single();

    if (error) throw new ApiError(500, error.message);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
