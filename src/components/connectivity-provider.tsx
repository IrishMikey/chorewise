"use client";

import { useEffect, useSyncExternalStore } from "react";
import { WifiOffIcon } from "lucide-react";
import { toast } from "sonner";
import { flushQueue, getQueueLength } from "@/lib/offline-queue";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getSnapshot() {
  return navigator.onLine;
}

function getServerSnapshot() {
  return true; // assume online for the SSR/first-paint snapshot
}

export function ConnectivityProvider() {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!isOnline) return;
    const pending = getQueueLength();
    if (pending === 0) return;

    flushQueue().then(() => {
      toast.success(pending === 1 ? "Synced 1 change made offline" : `Synced ${pending} changes made offline`);
    });
  }, [isOnline]);

  if (isOnline) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-1.5 border-b bg-muted py-1 text-xs text-muted-foreground">
      <WifiOffIcon className="size-3.5" />
      Offline — changes will sync when you&apos;re back
    </div>
  );
}
