import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { HOUSEHOLD_COOKIE } from "@/lib/current-household";
import { DEFAULT_SUPPLIES, DEFAULT_TASKS } from "@/lib/seed-data";
import { formatDateKey, localDateKey, mondayOf } from "@/lib/timezone";

const DEFAULT_TIMEZONE = "Europe/Dublin";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const displayName = typeof body?.displayName === "string" ? body.displayName.trim() : "";

  if (!name || !displayName) {
    return NextResponse.json({ error: "Household name and display name are required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const rotationStartDate = formatDateKey(mondayOf(localDateKey(new Date(), DEFAULT_TIMEZONE)));

  const { data: household, error: householdError } = await admin
    .from("households")
    .insert({
      name,
      timezone: DEFAULT_TIMEZONE,
      rotation_start_date: rotationStartDate,
      rotation_length_weeks: 1,
    })
    .select("id")
    .single();

  if (householdError || !household) {
    return NextResponse.json({ error: householdError?.message ?? "Failed to create household" }, { status: 500 });
  }

  const { data: member, error: memberError } = await admin
    .from("household_members")
    .insert({
      household_id: household.id,
      user_id: user.id,
      role: "admin",
      display_name: displayName,
    })
    .select("id")
    .single();

  if (memberError || !member) {
    await admin.from("households").delete().eq("id", household.id);
    return NextResponse.json({ error: memberError?.message ?? "Failed to add member" }, { status: 500 });
  }

  await admin.from("rotation_weeks").insert({
    household_id: household.id,
    week_index: 0,
    member_ids: [member.id],
  });

  await admin.from("tasks").insert(
    DEFAULT_TASKS.map((task) => ({
      household_id: household.id,
      name: task.name,
      frequency: task.frequency,
      sort_order: task.sort_order,
    })),
  );

  await admin.from("supplies").insert(
    DEFAULT_SUPPLIES.map((item) => ({
      household_id: household.id,
      item,
    })),
  );

  const response = NextResponse.json({ householdId: household.id });
  response.cookies.set(HOUSEHOLD_COOKIE, household.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
