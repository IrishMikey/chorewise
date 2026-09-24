"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { useHousehold } from "@/lib/household-context";
import { useHouseholdData } from "@/hooks/use-household-data";
import { RotationEditor } from "@/components/settings/rotation-editor";
import { TaskManager } from "@/components/settings/task-manager";
import { MemberManager } from "@/components/settings/member-manager";
import { HouseholdSettingsForm } from "@/components/settings/household-settings-form";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsPage() {
  const { householdId, role, memberId } = useHousehold();
  const { household, members, tasks, rotationWeeks, loading } = useHouseholdData(householdId);

  if (role !== "admin") {
    return <p className="text-center text-sm text-muted-foreground">Only the household admin can view settings.</p>;
  }

  if (loading && !household) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!household) return null;

  return (
    <div className="flex flex-col gap-4">
      <Button
        variant="ghost"
        size="sm"
        className="self-start"
        nativeButton={false}
        render={<Link href="/dashboard" />}
      >
        <ArrowLeftIcon /> Back
      </Button>

      <RotationEditor household={household} members={members} rotationWeeks={rotationWeeks} />
      <TaskManager householdId={householdId} tasks={tasks} />
      <MemberManager householdId={householdId} members={members} currentMemberId={memberId} />
      <HouseholdSettingsForm household={household} />
    </div>
  );
}
