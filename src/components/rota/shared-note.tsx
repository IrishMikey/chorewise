"use client";

import { useState } from "react";
import { PencilIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function SharedNote({
  note,
  onSave,
}: {
  note: string;
  onSave: (note: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(note);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    await onSave(draft.trim());
    setSaving(false);
    setOpen(false);
  }

  return (
    <Card className="bg-muted/50">
      <CardContent className="flex items-start justify-between gap-3 py-3 text-sm text-muted-foreground">
        <p>{note}</p>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (next) setDraft(note);
          }}
        >
          <DialogTrigger render={<Button variant="ghost" size="icon-sm" className="shrink-0" />}>
            <PencilIcon />
            <span className="sr-only">Edit note</span>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Shared-space note</DialogTitle>
            </DialogHeader>
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} />
            <DialogFooter>
              <Button onClick={handleSave} disabled={saving || !draft.trim()}>
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
