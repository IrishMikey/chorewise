"use client";

import { CheckIcon } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { ItemThumbnail } from "./item-thumbnail";
import { bucketedTimeAgo } from "@/lib/relative-time";
import type { MemberRow, TaskRow } from "@/hooks/use-household-data";

export function TaskItem({
  task,
  members,
  onToggle,
  onOpen,
}: {
  task: TaskRow;
  members: MemberRow[];
  onToggle: () => void;
  onOpen: () => void;
}) {
  const checkedBy = task.checked_by ? members.find((m) => m.id === task.checked_by) : null;

  return (
    <div className={cn("group/field flex items-start gap-3 py-2.5", task.checked && "opacity-60")}>
      <button
        type="button"
        aria-pressed={task.checked}
        aria-label={`Mark ${task.name} as ${task.checked ? "not done" : "done"}`}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className={cn(
          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
          task.checked
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border text-transparent hover:border-muted-foreground",
        )}
      >
        <CheckIcon className="size-3.5" strokeWidth={3} />
      </button>
      <ItemThumbnail url={task.photo_urls[0]} />
      <Button
        variant="ghost"
        onClick={onOpen}
        className="h-auto w-full flex-col items-start justify-start gap-0.5 px-1 py-0.5 text-left font-normal"
      >
        <span className={task.checked ? "text-muted-foreground line-through" : ""}>{task.name}</span>
        {task.checked && checkedBy && task.checked_at ? (
          <span className="text-xs text-muted-foreground">
            {checkedBy.display_name} · {bucketedTimeAgo(new Date(task.checked_at))}
          </span>
        ) : task.frequency === "every_n_days" ? (
          <Chip variant="neutral">Every {task.interval_days} days</Chip>
        ) : null}
      </Button>
    </div>
  );
}
