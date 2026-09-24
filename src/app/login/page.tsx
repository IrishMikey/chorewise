"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { toast } from "sonner";
import { SprayCanIcon, Loader2Icon, MailIcon } from "lucide-react";
import { cn } from "cn";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            nonce: string;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: "standard" | "icon";
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              shape?: "rectangular" | "pill" | "circle" | "square";
              width?: number;
            },
          ) => void;
        };
      };
    };
  }
}

// Supabase's signInWithIdToken requires the raw nonce, while Google's
// initialize() takes its SHA-256 hash — this proves the credential was
// issued for this exact sign-in attempt.
async function generateNonce(): Promise<[raw: string, hashed: string]> {
  const raw = crypto.randomUUID();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return [raw, hashed];
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const nonceRef = useRef<string | null>(null);

  const handleCredentialResponse = useCallback(
    async (response: { credential: string }) => {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithIdToken({
        provider: "google",
        token: response.credential,
        nonce: nonceRef.current ?? undefined,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    },
    [router],
  );

  useEffect(() => {
    if (!googleReady || !window.google || !googleButtonRef.current) return;

    let cancelled = false;
    generateNonce().then(([raw, hashed]) => {
      if (cancelled || !window.google || !googleButtonRef.current) return;
      nonceRef.current = raw;
      window.google.accounts.id.initialize({
        client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
        callback: handleCredentialResponse,
        nonce: hashed,
      });
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: googleButtonRef.current.clientWidth || 300,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [googleReady, handleCredentialResponse]);

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setSending(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
  }

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setGoogleReady(true)}
      />
      <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-6">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <SprayCanIcon className="size-5 text-primary" />
          Rotawise
        </div>

        <Card className="w-full max-w-sm">
          <CardHeader>
            <CardTitle>Sign in</CardTitle>
            <CardDescription>
              {sent
                ? "Check your inbox for a sign-in link."
                : "Use your email or Google account to continue."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {!googleReady && (
              <div className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-border text-sm text-muted-foreground">
                <Loader2Icon className="size-4 animate-spin" />
                Loading Google sign-in…
              </div>
            )}
            <div ref={googleButtonRef} className={cn("flex w-full justify-center", !googleReady && "hidden")} />

            <div className="flex items-center gap-2">
              <Separator className="flex-1" />
              <span className="text-xs text-muted-foreground">or</span>
              <Separator className="flex-1" />
            </div>

            {sent ? (
              <p className="flex items-center justify-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                <MailIcon className="size-4" />
                Link sent to {email}
              </p>
            ) : (
              <form onSubmit={handleMagicLink} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={sending}>
                  {sending && <Loader2Icon className="animate-spin" />}
                  Send magic link
                </Button>
              </form>
            )}

            {process.env.NODE_ENV !== "production" && (
              <>
                <div className="flex items-center gap-2">
                  <Separator className="flex-1" />
                  <span className="text-xs text-muted-foreground">dev only</span>
                  <Separator className="flex-1" />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => {
                    window.location.href = "/api/dev-login";
                  }}
                >
                  Dev sign-in
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
