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
      notifyHousehold(
        task.household_id,
        {
          title: "ChoreWise",
          body: `${member.display_name} just did the ${task.name} 🧹`,
          url: "/dashboard",
        },
        { excludeUserId: user.id },
      ).catch((err) => console.error("Failed to send activity push", err));
    }

    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
