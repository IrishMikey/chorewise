"use client";

import { createContext, useContext } from "react";

export type HouseholdSummary = {
  id: string;
  name: string;
  role: string;
  memberId: string;
  displayName: string;
};

export type HouseholdContextValue = {
  householdId: string;
  memberId: string;
  role: string;
  displayName: string;
  households: HouseholdSummary[];
};

const HouseholdContext = createContext<HouseholdContextValue | null>(null);

export function HouseholdProvider({
  value,
  children,
}: {
  value: HouseholdContextValue;
  children: React.ReactNode;
}) {
  return <HouseholdContext.Provider value={value}>{children}</HouseholdContext.Provider>;
}

export function useHousehold(): HouseholdContextValue {
  const ctx = useContext(HouseholdContext);
  if (!ctx) throw new Error("useHousehold must be used within HouseholdProvider");
  return ctx;
}
