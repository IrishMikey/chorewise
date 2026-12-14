import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BellRingIcon,
  RefreshCwIcon,
  ShoppingBasketIcon,
  SmartphoneIcon,
  SprayCanIcon,
  UsersIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";

const features = [
  {
    icon: UsersIcon,
    title: "Fair rotation",
    body: "Set who's in the house and the order they take turns. The rota moves on by itself each week.",
  },
  {
    icon: RefreshCwIcon,
    title: "Recurring tasks",
    body: "Daily, weekly and monthly chores that reset automatically in your household's own timezone.",
  },
  {
    icon: ShoppingBasketIcon,
    title: "Shared supplies",
    body: "One list for bin bags, sponges and washing-up liquid, so nobody buys three of the same thing.",
  },
  {
    icon: BellRingIcon,
    title: "Gentle reminders",
    body: "Push notifications nudge whoever's up when something is still left to do.",
  },
  {
    icon: SmartphoneIcon,
    title: "Works like an app",
    body: "Add it to your home screen on iPhone or Android. It even opens when you're offline.",
  },
];

export default async function RootPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between p-6">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <SprayCanIcon className="size-5 text-primary" />
          ChoreWise
        </div>
        <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
          Sign in
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-16 px-6 pb-16">
        <section className="flex flex-col items-center gap-6 pt-12 text-center sm:pt-20">
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            A cleaning rota your whole household can share
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground text-balance">
            Know whose turn it is, tick off chores together and keep track of
            supplies, all in one place.
          </p>
          <Link href="/login" className={buttonVariants({ size: "lg", className: "px-6" })}>
            Get started free
          </Link>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex flex-col gap-2 rounded-xl border bg-card p-5">
              <Icon className="size-5 text-primary" />
              <h2 className="font-semibold">{title}</h2>
              <p className="text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} ChoreWise
      </footer>
    </div>
  );
}
