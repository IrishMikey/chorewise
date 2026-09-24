"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CopyIcon, Trash2Icon, UserPlusIcon, UsersIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { MemberRow } from "@/hooks/use-household-data";

export function MemberManager({
  householdId,
  members,
  currentMemberId,
}: {
  householdId: string;
  members: MemberRow[];
  currentMemberId: string;
}) {
  const [generating, setGenerating] = useState(false);
  const [invite, setInvite] = useState<{ code: string; url: string } | null>(null);

  async function handleGenerateInvite() {
    setGenerating(true);
    const res = await fetch("/api/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ householdId }),
    });
    setGenerating(false);
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? "Failed to create invite");
      return;
    }
    setInvite({ code: data.code, url: `${window.location.origin}/onboarding?code=${data.code}` });
  }

  async function copyInvite() {
    if (!invite) return;
    await navigator.clipboard.writeText(invite.url);
    toast.success("Invite link copied");
  }

  async function handleRemove(id: string) {
    const res = await fetch(`/api/members/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      toast.error(data?.error ?? "Failed to remove member");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5">
          <UsersIcon className="size-4 text-muted-foreground" />
          Members
        </CardTitle>
        <CardDescription>Invite people and manage who&apos;s in this household.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="divide-y rounded-md border">
          {members.map((member) => (
            <div key={member.id} className="flex items-center gap-2 px-3 py-2">
              <span className="flex-1 text-sm">{member.display_name}</span>
              {member.role === "admin" && <Badge variant="secondary">Admin</Badge>}
              {member.id !== currentMemberId && (
                <AlertDialog>
                  <AlertDialogTrigger render={<Button variant="ghost" size="icon-xs" />}>
                    <Trash2Icon className="text-muted-foreground" />
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remove {member.display_name}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        They&apos;ll lose access to this household immediately.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction variant="destructive" onClick={() => handleRemove(member.id)}>
                        Remove
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          ))}
        </div>

        {invite ? (
          <div className="flex items-center gap-2 rounded-md border border-dashed p-2">
            <code className="flex-1 text-sm">{invite.code}</code>
            <Button variant="outline" size="sm" onClick={copyInvite}>
              <CopyIcon /> Copy link
            </Button>
          </div>
        ) : (
          <Button variant="outline" onClick={handleGenerateInvite} disabled={generating} className="self-start">
            <UserPlusIcon /> Generate invite link
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
