import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireMembership, requireUser } from "@/lib/api-auth";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const user = await requireUser(supabase);

    const { data: supply } = await supabase
      .from("supplies")
      .select("household_id")
      .eq("id", id)
      .maybeSingle();
    if (!supply) throw new ApiError(404, "Item not found");

    const member = await requireMembership(supabase, supply.household_id, user.id);

    const body = await request.json().catch(() => null);
    const runningLow = Boolean(body?.runningLow);

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("supplies")
      .update({
        running_low: runningLow,
        updated_by: member.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new ApiError(500, error.message);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
