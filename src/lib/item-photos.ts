import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError } from "@/lib/api-auth";

const BUCKET = "item-photos";
const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function uploadItemPhoto(
  kind: "tasks" | "supplies",
  householdId: string,
  itemId: string,
  file: File,
) {
  if (!ALLOWED_TYPES.has(file.type)) throw new ApiError(400, "Unsupported image type");
  if (file.size > MAX_BYTES) throw new ApiError(400, "Image is too large (max 8MB)");

  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${householdId}/${kind}/${itemId}/${crypto.randomUUID()}.${ext}`;

  const admin = createAdminClient();
  const { error } = await admin.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new ApiError(500, error.message);

  return admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function deleteItemPhoto(url: string) {
  const marker = `/object/public/${BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return;

  const admin = createAdminClient();
  await admin.storage.from(BUCKET).remove([url.slice(idx + marker.length)]);
}
