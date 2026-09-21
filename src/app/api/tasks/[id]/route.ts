import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireAdmin, requireUser } from "@/lib/api-auth";
import type { TablesUpdate } from "@/lib/supabase/database.types";

async function loadTaskHousehold(supabase: Awaited<ReturnType<typeof createClient>>, taskId: string) {
  const { data: task } = await supabase.from("tasks").select("household_id").eq("id", taskId).maybeSingle();
  if (!task) throw new ApiError(404, "Task not found");
  return task.household_id;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const user = await requireUser(supabase);
    const householdId = await loadTaskHousehold(supabase, id);
    await requireAdmin(supabase, householdId, user.id);

    const body = await request.json().catch(() => null);
    const update: Record<string, unknown> = {};
    if (typeof body?.name === "string") update.name = body.name.trim();
    if (typeof body?.frequency === "string") update.frequency = body.frequency;
    if (body?.intervalDays === null || typeof body?.intervalDays === "number") {
      update.interval_days = body.intervalDays;
    }
    if (typeof body?.sortOrder === "number") update.sort_order = body.sortOrder;

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("tasks")
      .update(update as TablesUpdate<"tasks">)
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
    const householdId = await loadTaskHousehold(supabase, id);
    await requireAdmin(supabase, householdId, user.id);

    const admin = createAdminClient();
    const { error } = await admin.from("tasks").delete().eq("id", id);
    if (error) throw new ApiError(500, error.message);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
