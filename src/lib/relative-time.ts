const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Bucketed "time ago" string per the style guide: never show sub-hour
 * precision. Under 24h -> "Xh ago" (minimum 1h), then "X day(s) ago".
 */
export function bucketedTimeAgo(date: Date, now: Date = new Date()): string {
  const diffMs = Math.max(0, now.getTime() - date.getTime());

  if (diffMs < DAY_MS) {
    const hours = Math.max(1, Math.round(diffMs / HOUR_MS));
    return `${hours}h ago`;
  }

  const days = Math.round(diffMs / DAY_MS);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
