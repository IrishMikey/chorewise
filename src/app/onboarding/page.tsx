"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { HomeIcon, Loader2Icon, UsersIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function OnboardingPage() {
  return (
    <Suspense>
      <OnboardingForm />
    </Suspense>
  );
}

function OnboardingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [displayName, setDisplayName] = useState("");
  const [householdName, setHouseholdName] = useState("");
  const [inviteCode, setInviteCode] = useState(() => searchParams.get("code")?.toUpperCase() ?? "");
  const [joinDisplayName, setJoinDisplayName] = useState("");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [step, setStep] = useState<"form" | "reminders">("form");
  const [newHouseholdId, setNewHouseholdId] = useState<string | null>(null);
  const [dailyEnabled, setDailyEnabled] = useState(true);
  const [dailyTime, setDailyTime] = useState("19:00");
  const [savingReminders, setSavingReminders] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      const name =
        (data.user?.user_metadata?.full_name as string | undefined) ??
        (data.user?.user_metadata?.name as string | undefined) ??
        data.user?.email?.split("@")[0] ??
        "";
      setDisplayName(name);
      setJoinDisplayName(name);
    });
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    const res = await fetch("/api/households", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: householdName, displayName }),
    });
    const data = await res.json();
    setCreating(false);
    if (!res.ok) {
      toast.error(data.error ?? "Failed to create household");
      return;
    }
    setNewHouseholdId(data.householdId);
    setStep("reminders");
  }

  async function handleFinishReminders() {
    if (!newHouseholdId) return;
    setSavingReminders(true);
    const res = await fetch("/api/household", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        householdId: newHouseholdId,
        dailyReminderEnabled: dailyEnabled,
        dailyReminderTime: dailyTime,
      }),
    });
    setSavingReminders(false);
    if (!res.ok) {
      toast.error("Failed to save reminder settings");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  function handleSkipReminders() {
    router.push("/dashboard");
    router.refresh();
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setJoining(true);
    const res = await fetch("/api/invites/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: inviteCode, displayName: joinDisplayName }),
    });
    const data = await res.json();
    setJoining(false);
    if (!res.ok) {
      toast.error(data.error ?? "Failed to join household");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  if (step === "reminders") {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-6">
        <Card className="w-full max-w-sm">
          <CardHeader>
            <p className="text-xs font-medium text-muted-foreground">Step 3</p>
            <CardTitle>Set up reminders</CardTitle>
            <CardDescription>Get a daily nudge to check the rota. You can change this anytime in Settings.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="onboarding-daily-enabled">Daily reminder</Label>
              <Switch id="onboarding-daily-enabled" checked={dailyEnabled} onCheckedChange={setDailyEnabled} />
            </div>
            {dailyEnabled && (
              <Input
                type="time"
                value={dailyTime}
                onChange={(e) => setDailyTime(e.target.value)}
                className="w-fit"
              />
            )}
            <Button onClick={handleFinishReminders} disabled={savingReminders} className="w-full">
              {savingReminders && <Loader2Icon className="animate-spin" />}
              Continue to dashboard
            </Button>
            <Button variant="ghost" className="w-full" onClick={handleSkipReminders}>
              Skip for now
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <p className="text-xs font-medium text-muted-foreground">Step 2</p>
          <CardTitle>Welcome to Rotawise</CardTitle>
          <CardDescription>Create a household or join one with an invite code.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={searchParams.get("code") ? "join" : "create"}>
            <TabsList className="w-full">
              <TabsTrigger value="create" className="flex-1">
                <HomeIcon /> Create
              </TabsTrigger>
              <TabsTrigger value="join" className="flex-1">
                <UsersIcon /> Join
              </TabsTrigger>
            </TabsList>

            <TabsContent value="create">
              <form onSubmit={handleCreate} className="flex flex-col gap-3 pt-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="household-name">Household name</Label>
                  <Input
                    id="household-name"
                    required
                    placeholder="e.g. 12 Maple Street"
                    value={householdName}
                    onChange={(e) => setHouseholdName(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="display-name">Your name</Label>
                  <Input
                    id="display-name"
                    required
                    placeholder="How others will see you"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={creating} className="mt-1 w-full">
                  {creating && <Loader2Icon className="animate-spin" />}
                  Create household
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="join">
              <form onSubmit={handleJoin} className="flex flex-col gap-3 pt-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="invite-code">Invite code</Label>
                  <Input
                    id="invite-code"
                    required
                    placeholder="e.g. 7K4M9PXQ"
                    className="uppercase"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="join-display-name">Your name</Label>
                  <Input
                    id="join-display-name"
                    required
                    placeholder="How others will see you"
                    value={joinDisplayName}
                    onChange={(e) => setJoinDisplayName(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={joining} className="mt-1 w-full">
                  {joining && <Loader2Icon className="animate-spin" />}
                  Join household
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
