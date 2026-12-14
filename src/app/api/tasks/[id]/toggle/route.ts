import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireMembership, requireUser } from "@/lib/api-auth";
import { notifyHousehold } from "@/lib/push";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const user = await requireUser(supabase);

    const { data: task } = await supabase
      .from("tasks")
      .select("household_id, name")
      .eq("id", id)
      .maybeSingle();
    if (!task) throw new ApiError(404, "Task not found");

    const member = await requireMembership(supabase, task.household_id, user.id);

    const body = await request.json().catch(() => null);
    const checked = Boolean(body?.checked);

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("tasks")
      .update({
        checked,
        checked_by: checked ? member.id : null,
        checked_at: checked ? new Date().toISOString() : null,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new ApiError(500, error.message);

    if (checked) {
      notifyOthers(task.household_id, user.id, `${member.display_name} just did the ${task.name} 🧹`).catch((err) =>
        console.error("Failed to send activity push", err),
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}

/** Pushes everyone else in the household who hasn't turned completion alerts off. */
async function notifyOthers(householdId: string, actorUserId: string, body: string) {
  const admin = createAdminClient();
  const { data: optedOut } = await admin
    .from("household_members")
    .select("user_id")
    .eq("household_id", householdId)
    .eq("notify_on_completion", false);

  await notifyHousehold(
    householdId,
    { title: "ChoreWise", body, url: "/dashboard" },
    { excludeUserIds: [actorUserId, ...(optedOut ?? []).map((m) => m.user_id)] },
  );
}
