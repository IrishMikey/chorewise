"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { loadSnapshot, saveSnapshot } from "@/lib/offline-cache";
import type { Tables } from "@/lib/supabase/database.types";

export type HouseholdRow = Tables<"households">;
export type MemberRow = Tables<"household_members">;
export type TaskRow = Tables<"tasks">;
export type SupplyRow = Tables<"supplies">;
export type RotationWeekRow = Tables<"rotation_weeks">;

type Snapshot = {
  household: HouseholdRow;
  members: MemberRow[];
  tasks: TaskRow[];
  supplies: SupplyRow[];
  rotationWeeks: RotationWeekRow[];
};

export function useHouseholdData(householdId: string) {
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [isStale, setIsStale] = useState(false);
  const supabaseRef = useRef(createClient());

  // Reset to a loading state when switching households — set during render
  // (React's documented "adjust state" pattern), not inside the effect below.
  const [lastHouseholdId, setLastHouseholdId] = useState(householdId);
  if (householdId !== lastHouseholdId) {
    setLastHouseholdId(householdId);
    setLoading(true);
  }

  const fetchAll = useCallback(async () => {
    const supabase = supabaseRef.current;
    const [householdRes, membersRes, tasksRes, suppliesRes, rotationRes] = await Promise.all([
      supabase.from("households").select("*").eq("id", householdId).single(),
      supabase.from("household_members").select("*").eq("household_id", householdId),
      supabase.from("tasks").select("*").eq("household_id", householdId).order("sort_order"),
      supabase.from("supplies").select("*").eq("household_id", householdId).order("created_at"),
      supabase.from("rotation_weeks").select("*").eq("household_id", householdId).order("week_index"),
    ]);

    if (householdRes.error || !householdRes.data) {
      throw householdRes.error ?? new Error("Household not found");
    }

    const snapshot: Snapshot = {
      household: householdRes.data,
      members: membersRes.data ?? [],
      tasks: tasksRes.data ?? [],
      supplies: suppliesRes.data ?? [],
      rotationWeeks: rotationRes.data ?? [],
    };

    setData(snapshot);
    setIsStale(false);
    saveSnapshot(householdId, snapshot);
  }, [householdId]);

  useEffect(() => {
    let cancelled = false;

    fetchAll()
      .catch(() => {
        const cached = loadSnapshot<Snapshot>(householdId);
        if (cached && !cancelled) {
          setData(cached.data);
          setIsStale(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const supabase = supabaseRef.current;
    const refetch = () => fetchAll().catch(() => {});
    const channel = supabase
      .channel(`household-${householdId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `household_id=eq.${householdId}` },
        refetch,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "supplies", filter: `household_id=eq.${householdId}` },
        refetch,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rotation_weeks", filter: `household_id=eq.${householdId}` },
        refetch,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "household_members", filter: `household_id=eq.${householdId}` },
        refetch,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "households", filter: `id=eq.${householdId}` },
        refetch,
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [householdId, fetchAll]);

  const patchTask = useCallback((taskId: string, patch: Partial<TaskRow>) => {
    setData((prev) =>
      prev ? { ...prev, tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)) } : prev,
    );
  }, []);

  const patchSupply = useCallback((supplyId: string, patch: Partial<SupplyRow>) => {
    setData((prev) =>
      prev
        ? { ...prev, supplies: prev.supplies.map((s) => (s.id === supplyId ? { ...s, ...patch } : s)) }
        : prev,
    );
  }, []);

  return {
    household: data?.household,
    members: data?.members ?? [],
    tasks: data?.tasks ?? [],
    supplies: data?.supplies ?? [],
    rotationWeeks: data?.rotationWeeks ?? [],
    loading,
    isStale,
    refresh: fetchAll,
    patchTask,
    patchSupply,
  };
}
