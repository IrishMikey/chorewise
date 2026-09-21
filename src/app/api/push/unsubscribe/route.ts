import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireUser } from "@/lib/api-auth";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const user = await requireUser(supabase);
    const body = await request.json().catch(() => null);

    const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
    if (!endpoint) throw new ApiError(400, "endpoint is required");

    const admin = createAdminClient();
    const { error } = await admin
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", endpoint)
      .eq("user_id", user.id);

    if (error) throw new ApiError(500, error.message);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
