"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { CheckIcon, ChevronsUpDownIcon, LogOutIcon, PlusIcon, SettingsIcon, SprayCanIcon } from "lucide-react";
import { useHousehold } from "@/lib/household-context";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "./theme-toggle";

export function DashboardHeader() {
  const router = useRouter();
  const { householdId, role, households } = useHousehold();
  const [switching, setSwitching] = useState(false);

  const current = households.find((h) => h.id === householdId);

  async function switchHousehold(id: string) {
    if (id === householdId) return;
    setSwitching(true);
    await fetch("/api/household/select", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ householdId: id }),
    });
    setSwitching(false);
    router.push("/dashboard");
    router.refresh();
  }

  async function signOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between gap-2 border-b bg-background/95 px-4 py-3 backdrop-blur">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" className="max-w-[60vw] gap-1.5 px-2" disabled={switching} />}
        >
          <SprayCanIcon className="size-4 shrink-0 text-primary" />
          <span className="truncate font-semibold">{current?.name ?? "ChoreWise"}</span>
          {households.length > 1 && <ChevronsUpDownIcon className="size-3.5 shrink-0 text-muted-foreground" />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          {households.map((h) => (
            <DropdownMenuItem key={h.id} onClick={() => switchHousehold(h.id)}>
              {h.id === householdId ? <CheckIcon /> : <span className="size-4" />}
              <span className="truncate">{h.name}</span>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem render={<Link href="/onboarding" />}>
            <PlusIcon /> Create or join another
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="flex items-center gap-1">
        <ThemeToggle />
        {role === "admin" && (
          <Button variant="ghost" size="icon" render={<Link href="/dashboard/settings" />}>
            <SettingsIcon />
            <span className="sr-only">Settings</span>
          </Button>
        )}
        <Button variant="ghost" size="icon" onClick={signOut}>
          <LogOutIcon />
          <span className="sr-only">Sign out</span>
        </Button>
      </div>
    </header>
  );
}
