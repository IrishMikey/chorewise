"use client";

import { useState } from "react";
import { toast } from "sonner";
import { MinusIcon, PlusIcon, RepeatIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import type { HouseholdRow, MemberRow, RotationWeekRow } from "@/hooks/use-household-data";

type WeekDraft = { weekIndex: number; memberIds: string[] };

export function RotationEditor({
  household,
  members,
  rotationWeeks,
}: {
  household: HouseholdRow;
  members: MemberRow[];
  rotationWeeks: RotationWeekRow[];
}) {
  function buildInitialWeeks(): WeekDraft[] {
    return Array.from({ length: household.rotation_length_weeks }, (_, i) => ({
      weekIndex: i,
      memberIds: rotationWeeks.find((w) => w.week_index === i)?.member_ids ?? [],
    }));
  }

  const [weeks, setWeeks] = useState<WeekDraft[]>(buildInitialWeeks);
  const [startDate, setStartDate] = useState(household.rotation_start_date);
  const [saving, setSaving] = useState(false);

  // Re-derive the draft when switching households or when the saved
  // pattern length changes underneath us — but not on every realtime
  // tick, so in-progress edits aren't clobbered. This is React's
  // documented "adjust state during render" pattern, not an effect, so it
  // doesn't cause an extra commit/paint cycle.
  const syncKey = `${household.id}:${household.rotation_length_weeks}`;
  const [lastSyncKey, setLastSyncKey] = useState(syncKey);
  if (syncKey !== lastSyncKey) {
    setLastSyncKey(syncKey);
    setWeeks(buildInitialWeeks());
    setStartDate(household.rotation_start_date);
  }

  function addWeek() {
    setWeeks((prev) => [...prev, { weekIndex: prev.length, memberIds: [] }]);
  }

  function removeWeek() {
    setWeeks((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }

  function toggleMember(weekIndex: number, memberId: string, on: boolean) {
    setWeeks((prev) =>
      prev.map((w) =>
        w.weekIndex === weekIndex
          ? { ...w, memberIds: on ? [...w.memberIds, memberId] : w.memberIds.filter((id) => id !== memberId) }
          : w,
      ),
    );
  }

  async function handleSave() {
    setSaving(true);
    const res = await fetch("/api/rotation", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        householdId: household.id,
        rotationStartDate: startDate,
        rotationLengthWeeks: weeks.length,
        weeks,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      toast.error(data?.error ?? "Failed to save rotation");
      return;
    }
    toast.success("Rotation saved");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <RepeatIcon className="size-4 text-muted-foreground" />
          Rotation
        </CardTitle>
        <CardDescription>Assign any combination of members to each week. The pattern repeats.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="rotation-start">Pattern starts on</Label>
          <Input
            id="rotation-start"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-fit"
          />
        </div>

        <div className="flex flex-col gap-3">
          {weeks.map((week) => (
            <div key={week.weekIndex} className="rounded-md border p-3">
              <p className="mb-2 text-sm font-medium">Week {week.weekIndex + 1}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {members.map((member) => (
                  <Label key={member.id} className="flex items-center gap-2 font-normal">
                    <Checkbox
                      checked={week.memberIds.includes(member.id)}
                      onCheckedChange={(checked) => toggleMember(week.weekIndex, member.id, checked === true)}
                    />
                    {member.display_name}
                  </Label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={addWeek}>
            <PlusIcon /> Add week
          </Button>
          <Button variant="outline" size="sm" onClick={removeWeek} disabled={weeks.length <= 1}>
            <MinusIcon /> Remove week
          </Button>
        </div>

        <Button onClick={handleSave} disabled={saving} className="self-start">
          Save rotation
        </Button>
      </CardContent>
    </Card>
  );
}
