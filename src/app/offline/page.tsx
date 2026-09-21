import { WifiOffIcon } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center">
      <WifiOffIcon className="size-10 text-muted-foreground" />
      <h1 className="text-lg font-semibold">You&apos;re offline</h1>
      <p className="max-w-xs text-sm text-muted-foreground">
        This page hasn&apos;t been loaded before, so there&apos;s nothing cached to show yet.
        Reconnect and try again.
      </p>
    </div>
  );
}
