"use client";

import { useState } from "react";
import { BellIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { isIosNonStandalone, isPushSupported, subscribeToPush } from "@/lib/push-client";

const DISMISS_KEY = "chorewise:push-prompt-dismissed";

type Mode = "none" | "ios-add-to-home" | "prompt";

// Pure client-only feature detection (localStorage, iOS UA sniffing,
// Notification.permission) — this component is only ever mounted via
// next/dynamic with ssr:false, so it's safe to compute this directly in
// the initializer rather than an effect.
function initialMode(): Mode {
  if (localStorage.getItem(DISMISS_KEY) === "1") return "none";
  if (isIosNonStandalone()) return "ios-add-to-home";
  if (isPushSupported() && Notification.permission === "default") return "prompt";
  return "none";
}

export function PushPermissionPrompt({ householdId }: { householdId: string }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [subscribing, setSubscribing] = useState(false);

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    setMode("none");
  }

  async function handleEnable() {
    setSubscribing(true);
    const ok = await subscribeToPush(householdId);
    setSubscribing(false);
    if (ok) {
      toast.success("Notifications enabled");
      setMode("none");
    } else {
      toast.error("Couldn't enable notifications — check your browser permissions");
    }
  }

  if (mode === "none") return null;

  return (
    <Card className="border-dashed">
      <CardContent className="flex items-start gap-3 py-3">
        <BellIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="flex-1 text-sm">
          {mode === "ios-add-to-home" ? (
            <p>
              To get reminders on this iPhone, add ChoreWise to your Home Screen first: tap{" "}
              <span className="font-medium">Share → Add to Home Screen</span>, then open it from there.
            </p>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p>Get a reminder for outstanding tasks and a nudge when someone ticks something off.</p>
              <Button size="sm" onClick={handleEnable} disabled={subscribing} className="shrink-0">
                Enable
              </Button>
            </div>
          )}
        </div>
        <Button variant="ghost" size="icon-sm" className="shrink-0" onClick={dismiss}>
          <XIcon />
        </Button>
      </CardContent>
    </Card>
  );
}
