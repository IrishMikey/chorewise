"use client";

import { useState } from "react";
import { PackageIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { ItemThumbnail } from "./item-thumbnail";
import { bucketedTimeAgo } from "@/lib/relative-time";
import { ItemDetailSheet, type DetailItem } from "./item-detail-sheet";
import type { MemberRow, SupplyRow } from "@/hooks/use-household-data";

async function uploadFile(url: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(url, { method: "POST", body: formData });
  if (!res.ok) throw new Error("Upload failed");
}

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
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  function toggleSupply(id: string) {
    const supply = supplies.find((s) => s.id === id);
    if (supply) onToggle(id, !supply.running_low);
  }

  const detailItems: DetailItem[] = supplies.map((supply) => {
    const flaggedBy = supply.updated_by ? members.find((m) => m.id === supply.updated_by) : null;
    return {
      id: supply.id,
      title: supply.item,
      categoryLabel: supply.running_low ? "Running low" : "In stock",
      categoryVariant: supply.running_low ? "warning" : "success",
      notes: supply.notes,
      photoUrls: supply.photo_urls,
      historyLine:
        flaggedBy && supply.updated_at
          ? `Last updated by ${flaggedBy.display_name} · ${bucketedTimeAgo(new Date(supply.updated_at))}`
          : undefined,
      completed: supply.running_low,
      doneLabel: "Mark as running low",
      undoLabel: "Mark as in stock",
    };
  });

  async function handleSaveNotes(id: string, notes: string) {
    const res = await fetch(`/api/supplies/${id}/details`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes }),
    });
    if (!res.ok) throw new Error("Failed to save note");
  }

  async function handleUploadPhoto(id: string, file: File) {
    await uploadFile(`/api/supplies/${id}/photos`, file);
  }

  async function handleDeletePhoto(id: string, url: string) {
    const res = await fetch(`/api/supplies/${id}/photos?url=${encodeURIComponent(url)}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete photo");
  }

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
        <CardTitle className="flex items-center gap-2">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-[12px] bg-muted text-foreground">
            <PackageIcon className="size-3.5" />
          </span>
          <span className="font-semibold">Supplies</span>
          <span className="text-xs font-normal text-muted-foreground">
            {supplies.length} {supplies.length === 1 ? "item" : "items"}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <div className="divide-y">
          {supplies.map((supply) => {
            const flaggedBy = supply.updated_by ? members.find((m) => m.id === supply.updated_by) : null;
            return (
              <div key={supply.id} className="group flex items-center gap-3 py-2.5">
                <Switch
                  checked={supply.running_low}
                  onCheckedChange={(checked) => onToggle(supply.id, checked)}
                  className="data-checked:bg-warning"
                />
                <ItemThumbnail url={supply.photo_urls[0]} />
                <Button
                  variant="ghost"
                  onClick={() => setOpenIndex(supplies.findIndex((s) => s.id === supply.id))}
                  className="h-auto flex-1 flex-col items-start justify-start gap-0.5 px-1 py-0.5 text-left font-normal"
                >
                  <span className="flex items-center gap-1.5">
                    <span className={supply.running_low ? "font-medium" : ""}>{supply.item}</span>
                    {supply.running_low && (
                      <Chip variant="warning" dot>
                        Running low
                      </Chip>
                    )}
                  </span>
                  {supply.running_low && flaggedBy && (
                    <span className="text-xs text-muted-foreground">flagged by {flaggedBy.display_name}</span>
                  )}
                </Button>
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

      <ItemDetailSheet
        items={detailItems}
        index={openIndex}
        onIndexChange={setOpenIndex}
        onClose={() => setOpenIndex(null)}
        onToggleComplete={toggleSupply}
        onSaveNotes={handleSaveNotes}
        onUploadPhoto={handleUploadPhoto}
        onDeletePhoto={handleDeletePhoto}
      />
    </Card>
  );
}
