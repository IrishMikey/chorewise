import { cookies } from "next/headers";

export const HOUSEHOLD_COOKIE = "rw_household";

export async function getSelectedHouseholdId(): Promise<string | null> {
  const store = await cookies();
  return store.get(HOUSEHOLD_COOKIE)?.value ?? null;
}
