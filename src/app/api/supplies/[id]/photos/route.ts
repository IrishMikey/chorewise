import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireMembership, requireUser } from "@/lib/api-auth";
import { deleteItemPhoto, uploadItemPhoto } from "@/lib/item-photos";

async function loadSupply(supabase: Awaited<ReturnType<typeof createClient>>, supplyId: string) {
  const { data } = await supabase
    .from("supplies")
    .select("household_id, photo_urls")
    .eq("id", supplyId)
    .maybeSingle();
  if (!data) throw new ApiError(404, "Item not found");
  return data;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const user = await requireUser(supabase);
    const supply = await loadSupply(supabase, id);
    await requireMembership(supabase, supply.household_id, user.id);

    const formData = await request.formData().catch(() => null);
    const file = formData?.get("file");
    if (!(file instanceof File)) throw new ApiError(400, "file is required");

    const url = await uploadItemPhoto("supplies", supply.household_id, id, file);

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("supplies")
      .update({ photo_urls: [...supply.photo_urls, url] })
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
    const supply = await loadSupply(supabase, id);
    await requireMembership(supabase, supply.household_id, user.id);

    const url = new URL(request.url).searchParams.get("url");
    if (!url || !supply.photo_urls.includes(url)) throw new ApiError(400, "Unknown photo");

    await deleteItemPhoto(url);

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("supplies")
      .update({ photo_urls: supply.photo_urls.filter((u) => u !== url) })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new ApiError(500, error.message);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
