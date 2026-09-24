import { CircleDashedIcon, ClipboardListIcon, HistoryIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { bucketedTimeAgo } from "@/lib/relative-time";
import type { MemberRow, TaskRow } from "@/hooks/use-household-data";

export function DashboardSummary({
  householdName,
  tasks,
  members,
}: {
  householdName: string;
  tasks: TaskRow[];
  members: MemberRow[];
}) {
  const pendingCount = tasks.filter((t) => !t.checked).length;
  const lastDone = tasks
    .filter((t) => t.checked && t.checked_at)
    .sort((a, b) => new Date(b.checked_at!).getTime() - new Date(a.checked_at!).getTime())[0];
  const lastDoneBy = lastDone?.checked_by ? members.find((m) => m.id === lastDone.checked_by) : null;

  const rows = [
    { icon: ClipboardListIcon, label: "All tasks", value: String(tasks.length) },
    { icon: CircleDashedIcon, label: "Pending", value: String(pendingCount) },
    {
      icon: HistoryIcon,
      label: "Last activity",
      value:
        lastDone && lastDone.checked_at
          ? `${lastDoneBy?.display_name ?? "Someone"} did ${lastDone.name} · ${bucketedTimeAgo(new Date(lastDone.checked_at))}`
          : "No activity yet",
    },
  ] as const;

  return (
    <div className="flex flex-col gap-2">
      <h1 className="px-1 text-xl font-bold text-foreground">{householdName}</h1>
      <Card>
        <CardContent className="divide-y">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center gap-3 py-2.5">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-[12px] bg-muted text-foreground">
                <row.icon className="size-3.5" />
              </span>
              <span className="shrink-0 text-sm text-muted-foreground">{row.label}</span>
              <span className="ml-auto min-w-0 truncate text-right text-sm font-medium">{row.value}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
