import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireMembership, requireUser } from "@/lib/api-auth";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const user = await requireUser(supabase);
    const body = await request.json().catch(() => null);

    const householdId = typeof body?.householdId === "string" ? body.householdId : "";
    const item = typeof body?.item === "string" ? body.item.trim() : "";
    if (!householdId || !item) throw new ApiError(400, "householdId and item are required");

    const member = await requireMembership(supabase, householdId, user.id);

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("supplies")
      .insert({ household_id: householdId, item, updated_by: member.id })
      .select()
      .single();

    if (error) throw new ApiError(500, error.message);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
