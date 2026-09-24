import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError, errorResponse, requireMembership, requireUser } from "@/lib/api-auth";
import { deleteItemPhoto, uploadItemPhoto } from "@/lib/item-photos";

async function loadTask(supabase: Awaited<ReturnType<typeof createClient>>, taskId: string) {
  const { data } = await supabase.from("tasks").select("household_id, photo_urls").eq("id", taskId).maybeSingle();
  if (!data) throw new ApiError(404, "Task not found");
  return data;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const user = await requireUser(supabase);
    const task = await loadTask(supabase, id);
    await requireMembership(supabase, task.household_id, user.id);

    const formData = await request.formData().catch(() => null);
    const file = formData?.get("file");
    if (!(file instanceof File)) throw new ApiError(400, "file is required");

    const url = await uploadItemPhoto("tasks", task.household_id, id, file);

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("tasks")
      .update({ photo_urls: [...task.photo_urls, url] })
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
    const task = await loadTask(supabase, id);
    await requireMembership(supabase, task.household_id, user.id);

    const url = new URL(request.url).searchParams.get("url");
    if (!url || !task.photo_urls.includes(url)) throw new ApiError(400, "Unknown photo");

    await deleteItemPhoto(url);

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("tasks")
      .update({ photo_urls: task.photo_urls.filter((u) => u !== url) })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new ApiError(500, error.message);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err);
  }
}
