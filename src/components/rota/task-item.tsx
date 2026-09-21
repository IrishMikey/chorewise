"use client";

import { formatDistanceToNowStrict } from "date-fns";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { MemberRow, TaskRow } from "@/hooks/use-household-data";

export function TaskItem({
  task,
  members,
  onToggle,
}: {
  task: TaskRow;
  members: MemberRow[];
  onToggle: (checked: boolean) => void;
}) {
  const checkedBy = task.checked_by ? members.find((m) => m.id === task.checked_by) : null;

  return (
    <div className="group/field flex items-start gap-3 py-2.5">
      <Checkbox
        id={`task-${task.id}`}
        checked={task.checked}
        onCheckedChange={(checked) => onToggle(checked === true)}
        className="mt-0.5"
      />
      <Label htmlFor={`task-${task.id}`} className="flex flex-1 flex-col gap-0.5 font-normal">
        <span className={task.checked ? "text-muted-foreground line-through" : ""}>{task.name}</span>
        {task.checked && checkedBy && task.checked_at ? (
          <span className="text-xs text-muted-foreground">
            {checkedBy.display_name} · {formatDistanceToNowStrict(new Date(task.checked_at), { addSuffix: true })}
          </span>
        ) : task.frequency === "every_n_days" ? (
          <span className="text-xs text-muted-foreground">every {task.interval_days} days</span>
        ) : null}
      </Label>
    </div>
  );
}
