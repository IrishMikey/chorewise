import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireAdmin, requireUser } from "@/lib/api-auth";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const user = await requireUser(supabase);

    const { data: targetMember } = await supabase
      .from("household_members")
      .select("household_id, role")
      .eq("id", id)
      .maybeSingle();
    if (!targetMember) throw new ApiError(404, "Member not found");

    const caller = await requireAdmin(supabase, targetMember.household_id, user.id);
    if (caller.id === id) {
      throw new ApiError(400, "Admins can't remove themselves — transfer admin or delete the household instead");
    }

    const admin = createAdminClient();

    // Reassign anything the removed member left checked/assigned so history stays intact.
    await admin.from("tasks").update({ checked_by: null }).eq("checked_by", id);
    await admin.from("supplies").update({ updated_by: null }).eq("updated_by", id);

    const { data: weeks } = await admin
      .from("rotation_weeks")
      .select("id, member_ids")
      .eq("household_id", targetMember.household_id)
      .contains("member_ids", [id]);

    for (const week of weeks ?? []) {
      await admin
        .from("rotation_weeks")
        .update({ member_ids: week.member_ids.filter((m: string) => m !== id) })
        .eq("id", week.id);
    }

    const { error } = await admin.from("household_members").delete().eq("id", id);
    if (error) throw new ApiError(500, error.message);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
