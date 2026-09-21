"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskItem } from "./task-item";
import type { MemberRow, TaskRow } from "@/hooks/use-household-data";

const GROUPS: { key: TaskRow["frequency"]; label: string }[] = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
  { key: "every_n_days", label: "Custom" },
];

export function TaskList({
  tasks,
  members,
  onToggle,
}: {
  tasks: TaskRow[];
  members: MemberRow[];
  onToggle: (taskId: string, checked: boolean) => void;
}) {
  const groups = GROUPS.map((g) => ({
    ...g,
    tasks: tasks.filter((t) => t.frequency === g.key).sort((a, b) => a.sort_order - b.sort_order),
  })).filter((g) => g.tasks.length > 0);

  if (groups.length === 0) {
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
      {groups.map((group) => (
        <Card key={group.key}>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">{group.label}</CardTitle>
          </CardHeader>
          <CardContent className="divide-y">
            {group.tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                members={members}
                onToggle={(checked) => onToggle(task.id, checked)}
              />
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
