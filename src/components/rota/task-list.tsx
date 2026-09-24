"use client";

import { useState } from "react";
import { CalendarDaysIcon, CalendarRangeIcon, CheckCircle2Icon, RepeatIcon, SunIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { bucketedTimeAgo } from "@/lib/relative-time";
import { TaskItem } from "./task-item";
import { ItemDetailSheet, type DetailItem } from "./item-detail-sheet";
import type { MemberRow, TaskRow } from "@/hooks/use-household-data";

const GROUPS: { key: TaskRow["frequency"]; label: string; icon: typeof SunIcon }[] = [
  { key: "daily", label: "Daily", icon: SunIcon },
  { key: "weekly", label: "Weekly", icon: CalendarDaysIcon },
  { key: "monthly", label: "Monthly", icon: CalendarRangeIcon },
  { key: "every_n_days", label: "Custom", icon: RepeatIcon },
];

function frequencyLabel(task: TaskRow) {
  if (task.frequency === "every_n_days") return `Every ${task.interval_days} days`;
  return task.frequency[0].toUpperCase() + task.frequency.slice(1);
}

async function uploadFile(url: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(url, { method: "POST", body: formData });
  if (!res.ok) throw new Error("Upload failed");
}

export function TaskList({
  tasks,
  members,
  onToggle,
}: {
  tasks: TaskRow[];
  members: MemberRow[];
  onToggle: (taskId: string, checked: boolean) => void;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const groups = GROUPS.map((g) => ({
    ...g,
    tasks: tasks.filter((t) => t.frequency === g.key && !t.checked).sort((a, b) => a.sort_order - b.sort_order),
  })).filter((g) => g.tasks.length > 0);

  const completedTasks = [...tasks]
    .filter((t) => t.checked)
    .sort((a, b) => new Date(b.checked_at ?? 0).getTime() - new Date(a.checked_at ?? 0).getTime());

  const flatTasks = [...groups.flatMap((g) => g.tasks), ...completedTasks];

  function toggleTask(taskId: string) {
    const task = flatTasks.find((t) => t.id === taskId);
    if (task) onToggle(taskId, !task.checked);
  }

  const detailItems: DetailItem[] = flatTasks.map((task) => {
    const checkedBy = task.checked_by ? members.find((m) => m.id === task.checked_by) : null;
    return {
      id: task.id,
      title: task.name,
      categoryLabel: frequencyLabel(task),
      categoryVariant: "neutral",
      notes: task.notes,
      photoUrls: task.photo_urls,
      historyLine:
        task.checked && checkedBy && task.checked_at
          ? `Last done by ${checkedBy.display_name} · ${bucketedTimeAgo(new Date(task.checked_at))}`
          : undefined,
      completed: task.checked,
      doneLabel: "Mark as done",
      undoLabel: "Mark as not done",
    };
  });

  async function handleSaveNotes(taskId: string, notes: string) {
    const res = await fetch(`/api/tasks/${taskId}/details`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    if (!res.ok) throw new Error("Failed to save note");
  }

  async function handleUploadPhoto(taskId: string, file: File) {
    await uploadFile(`/api/tasks/${taskId}/photos`, file);
  }

  async function handleDeletePhoto(taskId: string, url: string) {
    const res = await fetch(`/api/tasks/${taskId}/photos?url=${encodeURIComponent(url)}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete photo");
  }

  if (tasks.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          No tasks yet. Add some from Settings.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h3 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Pending</h3>
        {groups.length === 0 ? (
          <Card>
            <CardContent className="py-6 text-center text-sm text-muted-foreground">
              All caught up — nothing pending right now.
            </CardContent>
          </Card>
        ) : (
          groups.map((group) => (
            <Card key={group.key}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-[12px] bg-muted text-foreground">
                    <group.icon className="size-3.5" />
                  </span>
                  <span className="font-semibold">{group.label}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {group.tasks.length} {group.tasks.length === 1 ? "task" : "tasks"}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                {group.tasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    members={members}
                    onToggle={() => toggleTask(task.id)}
                    onOpen={() => setOpenIndex(flatTasks.findIndex((t) => t.id === task.id))}
                  />
                ))}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {completedTasks.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Completed</h3>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-[12px] bg-muted text-foreground">
                  <CheckCircle2Icon className="size-3.5" />
                </span>
                <span className="font-semibold">Completed</span>
                <span className="text-xs font-normal text-muted-foreground">{completedTasks.length}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y">
              {completedTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  members={members}
                  onToggle={() => toggleTask(task.id)}
                  onOpen={() => setOpenIndex(flatTasks.findIndex((t) => t.id === task.id))}
                />
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      <ItemDetailSheet
        items={detailItems}
        index={openIndex}
        onIndexChange={setOpenIndex}
        onClose={() => setOpenIndex(null)}
        onToggleComplete={toggleTask}
        onSaveNotes={handleSaveNotes}
        onUploadPhoto={handleUploadPhoto}
        onDeletePhoto={handleDeletePhoto}
      />
    </div>
  );
}
