import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSelectedHouseholdId } from "@/lib/current-household";
import { HouseholdProvider, type HouseholdSummary } from "@/lib/household-context";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { BottomTabBar } from "@/components/layout/bottom-tab-bar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: memberships } = await supabase
    .from("household_members")
    .select("id, role, display_name, household_id, households(name)")
    .eq("user_id", user.id);

  if (!memberships || memberships.length === 0) {
    redirect("/onboarding");
  }

  const households: HouseholdSummary[] = memberships.map((m) => ({
    id: m.household_id,
    name: m.households?.name ?? "Household",
    role: m.role,
    memberId: m.id,
    displayName: m.display_name,
  }));

  const requestedId = await getSelectedHouseholdId();
  const current = households.find((h) => h.id === requestedId) ?? households[0];

  return (
    <HouseholdProvider
      value={{
        householdId: current.id,
        memberId: current.memberId,
        role: current.role,
        displayName: current.displayName,
        households,
      }}
    >
      <div className="flex min-h-svh flex-col">
        <DashboardHeader />
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-5 py-4 pb-24">
          {children}
        </main>
        <BottomTabBar />
      </div>
    </HouseholdProvider>
  );
}
