"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { MemberRow } from "@/hooks/use-household-data";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 24 }, (_, h) => h);
const formatHour = (h: number) => `${String(h).padStart(2, "0")}:00`;

export function MyNotificationsForm({ member }: { member: MemberRow }) {
  const [reminderEnabled, setReminderEnabled] = useState(member.reminder_enabled);
  const [reminderHour, setReminderHour] = useState(member.reminder_hour);
  const [reminderDays, setReminderDays] = useState<number[]>(member.reminder_days);
  const [notifyOnCompletion, setNotifyOnCompletion] = useState(member.notify_on_completion);
  const [saving, setSaving] = useState(false);

  function toggleDay(day: number) {
    setReminderDays((days) => (days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort()));
  }

  async function handleSave() {
    setSaving(true);
    const res = await fetch("/api/members/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        householdId: member.household_id,
        reminderEnabled,
        reminderHour,
        reminderDays,
        notifyOnCompletion,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      toast.error(data?.error ?? "Failed to save notifications");
      return;
    }
    toast.success("Notifications saved");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>My notifications</CardTitle>
        <CardDescription>Only for you. Times use the household timezone.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="reminder-enabled">Chore reminder</Label>
            <Switch id="reminder-enabled" checked={reminderEnabled} onCheckedChange={setReminderEnabled} />
          </div>
          {reminderEnabled && (
            <>
              <Select value={String(reminderHour)} onValueChange={(v) => setReminderHour(Number(v))}>
                <SelectTrigger className="w-28" aria-label="Reminder time">
                  <SelectValue>{formatHour(reminderHour)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {HOURS.map((h) => (
                    <SelectItem key={h} value={String(h)}>
                      {formatHour(h)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reminder days">
                {WEEKDAYS.map((label, day) => {
                  const on = reminderDays.includes(day);
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleDay(day)}
                      className={cn(
                        "h-8 w-11 rounded-md border text-xs font-medium transition-colors",
                        on ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground",
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-4 border-t pt-4">
          <Label htmlFor="notify-completion" className="flex flex-col items-start gap-0.5">
            When someone completes a chore
            <span className="text-xs font-normal text-muted-foreground">Get a push when a housemate ticks one off.</span>
          </Label>
          <Switch id="notify-completion" checked={notifyOnCompletion} onCheckedChange={setNotifyOnCompletion} />
        </div>

        <Button onClick={handleSave} disabled={saving} className="self-start">
          Save notifications
        </Button>
      </CardContent>
    </Card>
  );
}
