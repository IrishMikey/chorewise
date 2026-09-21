import "server-only";
import { ApiError } from "./api-auth";

/** Vercel automatically sends `Authorization: Bearer $CRON_SECRET` on Cron Job requests when that env var is set. */
export function verifyCronSecret(request: Request) {
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    throw new ApiError(401, "Unauthorized");
  }
}
