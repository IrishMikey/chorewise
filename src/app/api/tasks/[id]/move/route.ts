import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireAdmin, requireUser } from "@/lib/api-auth";

/** Swaps sort_order with the adjacent task in the same frequency group. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const user = await requireUser(supabase);

    const { data: task } = await supabase
      .from("tasks")
      .select("household_id, frequency, sort_order")
      .eq("id", id)
      .maybeSingle();
    if (!task) throw new ApiError(404, "Task not found");

    await requireAdmin(supabase, task.household_id, user.id);

    const body = await request.json().catch(() => null);
    const direction = body?.direction === "up" ? "up" : body?.direction === "down" ? "down" : null;
    if (!direction) throw new ApiError(400, "direction must be 'up' or 'down'");

    const admin = createAdminClient();
    const { data: neighbor } = await admin
      .from("tasks")
      .select("id, sort_order")
      .eq("household_id", task.household_id)
      .eq("frequency", task.frequency)
      .order("sort_order", { ascending: direction === "down" })
      .gt("sort_order", direction === "down" ? task.sort_order : -1)
      .lt("sort_order", direction === "up" ? task.sort_order : Number.MAX_SAFE_INTEGER)
      .limit(1)
      .maybeSingle();

    if (!neighbor) return NextResponse.json({ ok: true }); // already at the edge

    await Promise.all([
      admin.from("tasks").update({ sort_order: neighbor.sort_order }).eq("id", id),
      admin.from("tasks").update({ sort_order: task.sort_order }).eq("id", neighbor.id),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
