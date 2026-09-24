"use client";

import dynamic from "next/dynamic";
import { toast } from "sonner";
import { useHousehold } from "@/lib/household-context";
import { useHouseholdData } from "@/hooks/use-household-data";
import { enqueueAction } from "@/lib/offline-queue";
import { DashboardSummary } from "@/components/rota/dashboard-summary";
import { CurrentWeekCard } from "@/components/rota/current-week-card";
import { TaskList } from "@/components/rota/task-list";
import { SuppliesList } from "@/components/rota/supplies-list";
import { SharedNote } from "@/components/rota/shared-note";
import { Skeleton } from "@/components/ui/skeleton";

// Pure browser-feature detection (Notification API, iOS UA sniffing) with
// no server-renderable content — skip SSR entirely rather than reconcile it.
const PushPermissionPrompt = dynamic(
  () => import("@/components/push/push-permission-prompt").then((m) => m.PushPermissionPrompt),
  { ssr: false },
);

export default function DashboardPage() {
  const { householdId } = useHousehold();
  const { household, members, tasks, supplies, rotationWeeks, loading, isStale, patchTask, patchSupply } =
    useHouseholdData(householdId);

  async function handleToggleTask(taskId: string, checked: boolean) {
    patchTask(taskId, { checked, checked_at: checked ? new Date().toISOString() : null });
    const url = `/api/tasks/${taskId}/toggle`;
    const body = { checked };

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("request failed");
    } catch {
      enqueueAction({ id: `task-${taskId}`, url, body });
    }
  }

  async function handleToggleSupply(id: string, runningLow: boolean) {
    patchSupply(id, { running_low: runningLow });
    const url = `/api/supplies/${id}/toggle`;
    const body = { runningLow };

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("request failed");
    } catch {
      enqueueAction({ id: `supply-${id}`, url, body });
    }
  }

  async function handleAddSupply(item: string) {
    const res = await fetch("/api/supplies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ householdId, item }),
    });
    if (!res.ok) toast.error("Failed to add item");
  }

  async function handleDeleteSupply(id: string) {
    const res = await fetch(`/api/supplies/${id}`, { method: "DELETE" });
    if (!res.ok) toast.error("Failed to remove item");
  }

  async function handleSaveNote(note: string) {
    const res = await fetch("/api/household/note", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ householdId, note }),
    });
    if (!res.ok) toast.error("Failed to save note");
  }

  if (loading && !household) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!household) {
    return <p className="text-center text-sm text-muted-foreground">Couldn&apos;t load this household.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {isStale && (
        <p className="rounded-md border border-dashed p-2 text-center text-xs text-muted-foreground">
          Showing your last synced data
        </p>
      )}
      <DashboardSummary householdName={household.name} tasks={tasks} members={members} />
      <CurrentWeekCard household={household} members={members} rotationWeeks={rotationWeeks} />
      <PushPermissionPrompt householdId={householdId} />
      <TaskList tasks={tasks} members={members} onToggle={handleToggleTask} />
      <SuppliesList
        supplies={supplies}
        members={members}
        onToggle={handleToggleSupply}
        onAdd={handleAddSupply}
        onDelete={handleDeleteSupply}
      />
      <SharedNote note={household.shared_space_note} onSave={handleSaveNote} />
    </div>
  );
}
