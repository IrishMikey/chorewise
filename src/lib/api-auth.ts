import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./supabase/database.types";

type Client = SupabaseClient<Database>;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function errorResponse(err: unknown) {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error(err);
  return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
}

export async function requireUser(supabase: Client) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new ApiError(401, "Not signed in");
  return user;
}

/** Returns the caller's household_members row, throwing 403 if they're not a member. */
export async function requireMembership(supabase: Client, householdId: string, userId: string) {
  const { data: member } = await supabase
    .from("household_members")
    .select("id, role, display_name")
    .eq("household_id", householdId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!member) throw new ApiError(403, "Not a member of this household");
  return member;
}

export async function requireAdmin(supabase: Client, householdId: string, userId: string) {
  const member = await requireMembership(supabase, householdId, userId);
  if (member.role !== "admin") throw new ApiError(403, "Only the household admin can do this");
  return member;
}
