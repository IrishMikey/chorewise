import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireMembership, requireUser } from "@/lib/api-auth";

async function loadSupplyHousehold(supabase: Awaited<ReturnType<typeof createClient>>, supplyId: string) {
  const { data } = await supabase.from("supplies").select("household_id").eq("id", supplyId).maybeSingle();
  if (!data) throw new ApiError(404, "Item not found");
  return data.household_id;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const user = await requireUser(supabase);
    const householdId = await loadSupplyHousehold(supabase, id);
    const member = await requireMembership(supabase, householdId, user.id);

    const body = await request.json().catch(() => null);
    const item = typeof body?.item === "string" ? body.item.trim() : null;
    if (!item) throw new ApiError(400, "item is required");

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("supplies")
      .update({ item, updated_by: member.id, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new ApiError(500, error.message);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const user = await requireUser(supabase);
    const householdId = await loadSupplyHousehold(supabase, id);
    await requireMembership(supabase, householdId, user.id);

    const admin = createAdminClient();
    const { error } = await admin.from("supplies").delete().eq("id", id);
    if (error) throw new ApiError(500, error.message);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
