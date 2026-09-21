import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateInviteCode } from "@/lib/invite-code";

const INVITE_TTL_DAYS = 7;

/** Admin creates an invite code/link for their household. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const householdId = typeof body?.householdId === "string" ? body.householdId : "";
  if (!householdId) {
    return NextResponse.json({ error: "householdId is required" }, { status: 400 });
  }

  const { data: isAdmin } = await supabase.rpc("is_household_admin", {
    p_household_id: householdId,
  });
  if (!isAdmin) {
    return NextResponse.json({ error: "Only the household admin can create invites" }, { status: 403 });
  }

  const { data: member } = await supabase
    .from("household_members")
    .select("id")
    .eq("household_id", householdId)
    .eq("user_id", user.id)
    .single();

  const admin = createAdminClient();
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 86_400_000).toISOString();

  let code = generateInviteCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const { error } = await admin.from("invites").insert({
      household_id: householdId,
      code,
      expires_at: expiresAt,
      created_by: member?.id ?? null,
    });
    if (!error) {
      return NextResponse.json({ code, expiresAt });
    }
    if (!error.message.includes("duplicate")) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    code = generateInviteCode(); // collision — retry with a fresh code
  }

  return NextResponse.json({ error: "Failed to generate a unique invite code" }, { status: 500 });
}
