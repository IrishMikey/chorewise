import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeSupabase, type FakeDb } from "@/test/fake-supabase";

const fake = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => fake.client }));

import { GET } from "../reset/route";

const SECRET = "test-secret";
const NOW = "2026-06-15T09:00:00.000Z"; // Monday, Dublin
const authed = () =>
  new Request("http://localhost/api/cron/reset", { headers: { authorization: `Bearer ${SECRET}` } });

function seed(): FakeDb {
  return {
    households: [{ id: "h1", rotation_start_date: "2026-01-05", timezone: "Europe/Dublin" }],
    tasks: [
      // Due (new week) and ticked: should be unticked.
      { id: "t1", household_id: "h1", frequency: "weekly", interval_days: null, last_reset_at: "2026-06-08T09:00:00Z", checked: true, checked_by: "m1", checked_at: "2026-06-10T09:00:00Z" },
      // Due but already unticked: only last_reset_at moves forward.
      { id: "t2", household_id: "h1", frequency: "daily", interval_days: null, last_reset_at: "2026-06-14T09:00:00Z", checked: false, checked_by: null, checked_at: null },
      // Not due (same month): untouched.
      { id: "t3", household_id: "h1", frequency: "monthly", interval_days: null, last_reset_at: "2026-06-01T09:00:00Z", checked: true, checked_by: "m1", checked_at: "2026-06-02T09:00:00Z" },
    ],
  };
}

describe("GET /api/cron/reset", () => {
  let db: FakeDb;

  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", SECRET);
    vi.useFakeTimers({ now: new Date(NOW) });
    db = seed();
    fake.client = createFakeSupabase(db).client;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("rejects requests without the cron secret", async () => {
    const res = await GET(new Request("http://localhost/api/cron/reset"));
    expect(res.status).toBe(401);
    expect(db.tasks[0].checked).toBe(true);
  });

  it("unticks due tasks and advances last_reset_at for every due task", async () => {
    const res = await GET(authed());
    expect(await res.json()).toEqual({ ok: true, resetCount: 1 });

    const [t1, t2, t3] = db.tasks;
    expect(t1).toMatchObject({ checked: false, checked_by: null, checked_at: null, last_reset_at: NOW });
    expect(t2).toMatchObject({ checked: false, last_reset_at: NOW });
    expect(t3).toMatchObject({ checked: true, last_reset_at: "2026-06-01T09:00:00Z" });
  });

  it("is idempotent when run again straight away", async () => {
    await GET(authed());
    const res = await GET(authed());
    expect(await res.json()).toEqual({ ok: true, resetCount: 0 });
  });
});
