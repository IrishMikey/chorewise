import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeSupabase, type FakeDb } from "@/test/fake-supabase";

const fake = vi.hoisted(() => ({ client: null as unknown }));
const notifyHousehold = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => fake.client }));
vi.mock("@/lib/push", () => ({ notifyHousehold }));

import { GET } from "../reminders/route";

const SECRET = "test-secret";
// Monday 15 June 2026, 19:00 in Dublin (UTC+1).
const NOW = "2026-06-15T18:00:00.000Z";
const authed = () =>
  new Request("http://localhost/api/cron/reminders", { headers: { authorization: `Bearer ${SECRET}` } });

function member(id: string, userId: string, name: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    user_id: userId,
    household_id: "h1",
    display_name: name,
    reminder_enabled: true,
    reminder_hour: 12,
    reminder_days: [0, 1, 2, 3, 4, 5, 6],
    last_reminder_at: null,
    ...overrides,
  };
}

function seed(overrides: Record<string, unknown> = {}): FakeDb {
  return {
    households: [
      {
        id: "h1",
        timezone: "Europe/Dublin",
        rotation_start_date: "2026-01-05",
        rotation_length_weeks: 2,
        daily_reminder_enabled: true,
        daily_reminder_time: "18:00",
        last_daily_reminder_at: null,
        weekly_reminder_enabled: true,
        weekly_reminder_day: 0,
        weekly_reminder_time: "09:00",
        last_weekly_reminder_at: null,
        monthly_reminder_enabled: false,
        monthly_reminder_day: 1,
        monthly_reminder_time: "09:00",
        last_monthly_reminder_at: null,
        ...overrides,
      },
    ],
    tasks: [
      { id: "t1", household_id: "h1", frequency: "daily", checked: false },
      { id: "t2", household_id: "h1", frequency: "daily", checked: false },
      { id: "t3", household_id: "h1", frequency: "daily", checked: true },
    ],
    // 2026-06-15 is week 23 since 5 Jan, so pattern index 1 of a 2-week rota.
    rotation_weeks: [
      { household_id: "h1", week_index: 0, member_ids: ["m1"] },
      { household_id: "h1", week_index: 1, member_ids: ["m2", "m3"] },
    ],
    household_members: [
      member("m1", "u1", "Aoife"),
      member("m2", "u2", "Cian", { reminder_hour: 20 }), // not yet: it's 19:00
      member("m3", "u3", "Niamh", { reminder_days: [1, 2] }), // not on Mondays
    ],
  };
}

describe("GET /api/cron/reminders", () => {
  let db: FakeDb;

  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", SECRET);
    vi.useFakeTimers({ now: new Date(NOW) });
    notifyHousehold.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  const run = async (overrides?: Record<string, unknown>) => {
    db = seed(overrides);
    fake.client = createFakeSupabase(db).client;
    return GET(authed());
  };

  it("rejects requests without the cron secret", async () => {
    db = seed();
    fake.client = createFakeSupabase(db).client;
    const res = await GET(new Request("http://localhost/api/cron/reminders"));
    expect(res.status).toBe(401);
    expect(notifyHousehold).not.toHaveBeenCalled();
  });

  it("sends each due member their own reminder and the week's rota names", async () => {
    const res = await run();
    expect(await res.json()).toEqual({ ok: true, sent: { daily: 1, weekly: 1, monthly: 0 } });

    expect(notifyHousehold).toHaveBeenCalledWith(
      "h1",
      expect.objectContaining({ body: "2 daily chores still to do today" }),
      { onlyUserIds: ["u1"] },
    );
    expect(notifyHousehold).toHaveBeenCalledWith(
      "h1",
      expect.objectContaining({ body: "Cian & Niamh on rota this week" }),
    );
    expect(db.households[0]).toMatchObject({ last_weekly_reminder_at: NOW });
    expect(db.household_members.map((m) => m.last_reminder_at)).toEqual([NOW, null, null]);
  });

  it("doesn't send again once already sent today and this week", async () => {
    db = seed({ last_weekly_reminder_at: "2026-06-15T08:00:00Z" });
    db.household_members[0].last_reminder_at = "2026-06-15T11:00:00Z";
    fake.client = createFakeSupabase(db).client;
    const res = await GET(authed());
    expect(await res.json()).toEqual({ ok: true, sent: { daily: 0, weekly: 0, monthly: 0 } });
    expect(notifyHousehold).not.toHaveBeenCalled();
  });

  it("skips members who turned their reminder off", async () => {
    db = seed({ weekly_reminder_enabled: false });
    db.household_members[0].reminder_enabled = false;
    fake.client = createFakeSupabase(db).client;
    const res = await GET(authed());
    expect(await res.json()).toEqual({ ok: true, sent: { daily: 0, weekly: 0, monthly: 0 } });
    expect(notifyHousehold).not.toHaveBeenCalled();
  });

  it("skips the daily push when nothing is outstanding but still records it", async () => {
    db = seed({ weekly_reminder_enabled: false });
    for (const t of db.tasks) t.checked = true;
    fake.client = createFakeSupabase(db).client;
    await GET(authed());
    expect(notifyHousehold).not.toHaveBeenCalled();
    expect(db.household_members[0].last_reminder_at).toBe(NOW);
  });
});
