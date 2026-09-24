"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowDownIcon, ArrowUpIcon, ListChecksIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TaskRow } from "@/hooks/use-household-data";

const FREQUENCY_LABELS: Record<TaskRow["frequency"], string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  every_n_days: "Every N days",
};

export function TaskManager({ householdId, tasks }: { householdId: string; tasks: TaskRow[] }) {
  const [name, setName] = useState("");
  const [frequency, setFrequency] = useState<TaskRow["frequency"]>("daily");
  const [intervalDays, setIntervalDays] = useState(3);
  const [adding, setAdding] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        householdId,
        name,
        frequency,
        intervalDays: frequency === "every_n_days" ? intervalDays : undefined,
      }),
    });
    setAdding(false);
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      toast.error(data?.error ?? "Failed to add task");
      return;
    }
    setName("");
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (!res.ok) toast.error("Failed to delete task");
  }

  async function handleMove(id: string, direction: "up" | "down") {
    const res = await fetch(`/api/tasks/${id}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ direction }),
    });
    if (!res.ok) toast.error("Failed to reorder task");
  }

  const groups = (["daily", "weekly", "monthly", "every_n_days"] as const).map((freq) => ({
    freq,
    items: tasks.filter((t) => t.frequency === freq).sort((a, b) => a.sort_order - b.sort_order),
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <ListChecksIcon className="size-4 text-muted-foreground" />
          Tasks
        </CardTitle>
        <CardDescription>Add, reorder or remove household tasks.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {groups.map(
          (group) =>
            group.items.length > 0 && (
              <div key={group.freq}>
                <p className="mb-1 text-xs font-medium text-muted-foreground">{FREQUENCY_LABELS[group.freq]}</p>
                <div className="divide-y rounded-md border">
                  {group.items.map((task, i) => (
                    <div key={task.id} className="flex items-center gap-1 px-3 py-1.5">
                      <span className="flex-1 text-sm">
                        {task.name}
                        {task.frequency === "every_n_days" && (
                          <span className="text-muted-foreground"> · every {task.interval_days}d</span>
                        )}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={i === 0}
                        onClick={() => handleMove(task.id, "up")}
                      >
                        <ArrowUpIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={i === group.items.length - 1}
                        onClick={() => handleMove(task.id, "down")}
                      >
                        <ArrowDownIcon />
                      </Button>
                      <Button variant="ghost" size="icon-xs" onClick={() => handleDelete(task.id)}>
                        <Trash2Icon className="text-muted-foreground" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ),
        )}

        <form onSubmit={handleAdd} className="flex flex-col gap-2 border-t pt-3">
          <div className="flex gap-2">
            <Input
              placeholder="New task name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="flex-1"
            />
            <Select value={frequency} onValueChange={(v) => setFrequency(v as TaskRow["frequency"])}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(FREQUENCY_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {frequency === "every_n_days" && (
            <div className="flex items-center gap-2 text-sm">
              Every
              <Input
                type="number"
                min={1}
                value={intervalDays}
                onChange={(e) => setIntervalDays(Number(e.target.value))}
                className="w-20"
              />
              days
            </div>
          )}
          <Button type="submit" disabled={adding || !name.trim()} className="self-start">
            <PlusIcon /> Add task
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
