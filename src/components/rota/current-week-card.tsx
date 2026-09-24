"use client";

import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { getRotationSchedule } from "@/lib/rotation";
import { toLocalDisplayDate } from "@/lib/timezone";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { HouseholdRow, MemberRow, RotationWeekRow } from "@/hooks/use-household-data";

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function namesForWeek(memberIds: string[], members: MemberRow[]): string {
  if (memberIds.length === 0) return "Unassigned";
  const names = memberIds.map((id) => members.find((m) => m.id === id)?.display_name ?? "?");
  return names.join(" & ");
}

export function CurrentWeekCard({
  household,
  members,
  rotationWeeks,
}: {
  household: HouseholdRow;
  members: MemberRow[];
  rotationWeeks: RotationWeekRow[];
}) {
  const schedule = getRotationSchedule(
    household.rotation_start_date,
    household.rotation_length_weeks,
    household.timezone,
    new Date(),
    4,
  );

  const [current, ...upcoming] = schedule;
  const currentMemberIds = rotationWeeks.find((w) => w.week_index === current.patternIndex)?.member_ids ?? [];
  const currentMembers = currentMemberIds.map((id) => members.find((m) => m.id === id)).filter(Boolean) as MemberRow[];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <CalendarIcon className="size-4 text-muted-foreground" />
          This week
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {currentMembers.length > 0 ? (
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {currentMembers.map((m) => (
                <Avatar key={m.id} className="border-2 border-background">
                  <AvatarFallback>{initials(m.display_name)}</AvatarFallback>
                </Avatar>
              ))}
            </div>
            <p className="text-lg font-semibold">{namesForWeek(currentMemberIds, members)}</p>
          </div>
        ) : (
          <p className="text-muted-foreground">No one&apos;s assigned this week</p>
        )}

        <div className="flex flex-col gap-1.5 border-t pt-3">
          {upcoming.map((entry) => {
            const memberIds = rotationWeeks.find((w) => w.week_index === entry.patternIndex)?.member_ids ?? [];
            return (
              <div
                key={entry.weekStartDate.toISOString()}
                className="flex items-center justify-between text-sm text-muted-foreground"
              >
                <span className="flex items-center gap-1.5">
                  <CalendarIcon className="size-3.5" />
                  {format(toLocalDisplayDate(entry.weekStartDate), "EEE d MMM")}
                </span>
                <span>{namesForWeek(memberIds, members)}</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
