import "server-only";
import webpush from "web-push";
import { createAdminClient } from "./supabase/admin";

let configured = false;

function ensureConfigured() {
  if (configured) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  configured = true;
}

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
};

/**
 * Sends a push payload to the subscriptions in a household. `onlyUserIds`
 * limits it to those users; `excludeUserIds` skips users (e.g. the member
 * who triggered the activity, or anyone who opted out). Prunes
 * subscriptions the push service reports as gone (404/410).
 */
export async function notifyHousehold(
  householdId: string,
  payload: PushPayload,
  options: { onlyUserIds?: string[]; excludeUserIds?: string[] } = {},
) {
  ensureConfigured();
  const admin = createAdminClient();

  let query = admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth, user_id")
    .eq("household_id", householdId);

  if (options.onlyUserIds) {
    if (options.onlyUserIds.length === 0) return;
    query = query.in("user_id", options.onlyUserIds);
  }

  const { data: rows, error } = await query;
  if (error || !rows) return;

  const excluded = new Set(options.excludeUserIds ?? []);
  const subscriptions = rows.filter((sub) => !excluded.has(sub.user_id));

  const staleIds: string[] = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify(payload),
        );
      } catch (err) {
        const statusCode = (err as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          staleIds.push(sub.id);
        }
      }
    }),
  );

  if (staleIds.length > 0) {
    await admin.from("push_subscriptions").delete().in("id", staleIds);
  }
}
