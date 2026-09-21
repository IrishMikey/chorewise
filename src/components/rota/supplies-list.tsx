"use client";

import { useState } from "react";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { MemberRow, SupplyRow } from "@/hooks/use-household-data";

export function SuppliesList({
  supplies,
  members,
  onToggle,
  onAdd,
  onDelete,
}: {
  supplies: SupplyRow[];
  members: MemberRow[];
  onToggle: (id: string, runningLow: boolean) => void;
  onAdd: (item: string) => void;
  onDelete: (id: string) => void;
}) {
  const [newItem, setNewItem] = useState("");

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newItem.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setNewItem("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm text-muted-foreground">Supplies</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <div className="divide-y">
          {supplies.map((supply) => {
            const flaggedBy = supply.updated_by ? members.find((m) => m.id === supply.updated_by) : null;
            return (
              <div key={supply.id} className="group flex items-center gap-3 py-2.5">
                <Switch checked={supply.running_low} onCheckedChange={(checked) => onToggle(supply.id, checked)} />
                <div className="flex flex-1 flex-col gap-0.5">
                  <span className={supply.running_low ? "font-medium" : ""}>{supply.item}</span>
                  {supply.running_low && flaggedBy && (
                    <span className="text-xs text-muted-foreground">flagged by {flaggedBy.display_name}</span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="opacity-0 group-hover:opacity-100"
                  onClick={() => onDelete(supply.id)}
                >
                  <Trash2Icon className="text-muted-foreground" />
                </Button>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAdd} className="flex items-center gap-2 pt-2">
          <Input
            placeholder="Add an item"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            className="h-8"
          />
          <Button type="submit" variant="outline" size="icon-sm" disabled={!newItem.trim()}>
            <PlusIcon />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
