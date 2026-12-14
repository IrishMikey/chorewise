import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { errorResponse } from "@/lib/api-auth";
import { verifyCronSecret } from "@/lib/cron-auth";
import { isMemberReminderDue, isMonthlyReminderDue, isWeeklyReminderDue } from "@/lib/reminders";
import { getCurrentPatternIndex } from "@/lib/rotation";
import { notifyHousehold } from "@/lib/push";

export async function GET(request: Request) {
  try {
    verifyCronSecret(request);
    const admin = createAdminClient();
    const now = new Date();

    const { data: households, error } = await admin.from("households").select("*");
    if (error) throw error;

    const sent = { daily: 0, weekly: 0, monthly: 0 };

    for (const household of households ?? []) {
      const { data: members } = await admin
        .from("household_members")
        .select("id, user_id, reminder_enabled, reminder_hour, reminder_days, last_reminder_at")
        .eq("household_id", household.id);
      const due = (members ?? []).filter((m) => isMemberReminderDue(m, household.timezone, now));

      if (due.length > 0) {
        const { data: outstanding } = await admin
          .from("tasks")
          .select("id")
          .eq("household_id", household.id)
          .eq("frequency", "daily")
          .eq("checked", false);
        const count = outstanding?.length ?? 0;

        for (const member of due) {
          if (count > 0) {
            await notifyHousehold(
              household.id,
              {
                title: "ChoreWise",
                body: count === 1 ? "1 daily chore still to do today" : `${count} daily chores still to do today`,
                url: "/dashboard",
              },
              { onlyUserIds: [member.user_id] },
            );
          }
          await admin.from("household_members").update({ last_reminder_at: now.toISOString() }).eq("id", member.id);
          sent.daily++;
        }
      }

      if (isWeeklyReminderDue(household, now)) {
        const patternIndex = getCurrentPatternIndex(
          household.rotation_start_date,
          household.rotation_length_weeks,
          household.timezone,
          now,
        );
        const { data: week } = await admin
          .from("rotation_weeks")
          .select("member_ids")
          .eq("household_id", household.id)
          .eq("week_index", patternIndex)
          .maybeSingle();

        let names = "no one";
        if (week?.member_ids?.length) {
          const { data: members } = await admin
            .from("household_members")
            .select("id, display_name")
            .in("id", week.member_ids);
          names = members?.map((m) => m.display_name).join(" & ") || names;
        }

        await notifyHousehold(household.id, {
          title: "ChoreWise — the week ahead",
          body: `${names} on rota this week`,
          url: "/dashboard",
        });
        await admin.from("households").update({ last_weekly_reminder_at: now.toISOString() }).eq("id", household.id);
        sent.weekly++;
      }

      if (isMonthlyReminderDue(household, now)) {
        const { data: outstanding } = await admin
          .from("tasks")
          .select("id")
          .eq("household_id", household.id)
          .eq("frequency", "monthly")
          .eq("checked", false);

        if ((outstanding?.length ?? 0) > 0) {
          await notifyHousehold(household.id, {
            title: "ChoreWise — monthly tasks",
            body:
              outstanding!.length === 1
                ? "1 monthly task due this month"
                : `${outstanding!.length} monthly tasks due this month`,
            url: "/dashboard",
          });
        }
        await admin
          .from("households")
          .update({ last_monthly_reminder_at: now.toISOString() })
          .eq("id", household.id);
        sent.monthly++;
      }
    }

    return NextResponse.json({ ok: true, sent });
  } catch (err) {
    return errorResponse(err);
  }
}
