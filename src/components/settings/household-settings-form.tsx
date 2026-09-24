"use client";

import { useState } from "react";
import { toast } from "sonner";
import { HomeIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { HouseholdRow } from "@/hooks/use-household-data";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function HouseholdSettingsForm({ household }: { household: HouseholdRow }) {
  const [name, setName] = useState(household.name);
  const [timezone, setTimezone] = useState(household.timezone);

  const [dailyEnabled, setDailyEnabled] = useState(household.daily_reminder_enabled);
  const [dailyTime, setDailyTime] = useState(household.daily_reminder_time.slice(0, 5));

  const [weeklyEnabled, setWeeklyEnabled] = useState(household.weekly_reminder_enabled);
  const [weeklyDay, setWeeklyDay] = useState(household.weekly_reminder_day);
  const [weeklyTime, setWeeklyTime] = useState(household.weekly_reminder_time.slice(0, 5));

  const [monthlyEnabled, setMonthlyEnabled] = useState(household.monthly_reminder_enabled);
  const [monthlyDay, setMonthlyDay] = useState(household.monthly_reminder_day);
  const [monthlyTime, setMonthlyTime] = useState(household.monthly_reminder_time.slice(0, 5));

  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    const res = await fetch("/api/household", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        householdId: household.id,
        name,
        timezone,
        dailyReminderEnabled: dailyEnabled,
        dailyReminderTime: dailyTime,
        weeklyReminderEnabled: weeklyEnabled,
        weeklyReminderDay: weeklyDay,
        weeklyReminderTime: weeklyTime,
        monthlyReminderEnabled: monthlyEnabled,
        monthlyReminderDay: monthlyDay,
        monthlyReminderTime: monthlyTime,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      toast.error(data?.error ?? "Failed to save settings");
      return;
    }
    toast.success("Settings saved");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <HomeIcon className="size-4 text-muted-foreground" />
          Household
        </CardTitle>
        <CardDescription>Name, timezone and reminder schedule.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="household-name">Name</Label>
          <Input id="household-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="timezone">Timezone (IANA name)</Label>
          <Input
            id="timezone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="Europe/Dublin"
          />
        </div>

        <div className="flex flex-col gap-3 border-t pt-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="daily-enabled">Daily reminder</Label>
            <Switch id="daily-enabled" checked={dailyEnabled} onCheckedChange={setDailyEnabled} />
          </div>
          {dailyEnabled && (
            <Input type="time" value={dailyTime} onChange={(e) => setDailyTime(e.target.value)} className="w-fit" />
          )}
        </div>

        <div className="flex flex-col gap-3 border-t pt-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="weekly-enabled">Weekly reminder</Label>
            <Switch id="weekly-enabled" checked={weeklyEnabled} onCheckedChange={setWeeklyEnabled} />
          </div>
          {weeklyEnabled && (
            <div className="flex items-center gap-2">
              <Select value={String(weeklyDay)} onValueChange={(v) => setWeeklyDay(Number(v))}>
                <SelectTrigger className="w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {WEEKDAYS.map((day, i) => (
                    <SelectItem key={day} value={String(i)}>
                      {day}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input type="time" value={weeklyTime} onChange={(e) => setWeeklyTime(e.target.value)} className="w-fit" />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t pt-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="monthly-enabled">Monthly reminder</Label>
            <Switch id="monthly-enabled" checked={monthlyEnabled} onCheckedChange={setMonthlyEnabled} />
          </div>
          {monthlyEnabled && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Day</span>
              <Input
                type="number"
                min={1}
                max={28}
                value={monthlyDay}
                onChange={(e) => setMonthlyDay(Number(e.target.value))}
                className="w-16"
              />
              <Input
                type="time"
                value={monthlyTime}
                onChange={(e) => setMonthlyTime(e.target.value)}
                className="w-fit"
              />
            </div>
          )}
        </div>

        <Button onClick={handleSave} disabled={saving} className="self-start">
          Save settings
        </Button>
      </CardContent>
    </Card>
  );
}
