import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireMembership, requireUser } from "@/lib/api-auth";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const user = await requireUser(supabase);

    const { data: task } = await supabase.from("tasks").select("household_id").eq("id", id).maybeSingle();
    if (!task) throw new ApiError(404, "Task not found");
    await requireMembership(supabase, task.household_id, user.id);

    const body = await request.json().catch(() => null);
    if (typeof body?.notes !== "string") throw new ApiError(400, "notes is required");

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("tasks")
      .update({ notes: body.notes })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new ApiError(500, error.message);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
