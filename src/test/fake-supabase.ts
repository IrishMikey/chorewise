/**
 * Minimal in-memory stand-in for the Supabase query builder, covering only
 * the chain methods the cron routes use (select/update/eq/in/maybeSingle).
 */
type Row = Record<string, unknown>;
type Filter = (row: Row) => boolean;

export type FakeDb = Record<string, Row[]>;

export function createFakeSupabase(db: FakeDb) {
  const updates: { table: string; values: Row; ids: unknown[] }[] = [];

  function from(table: string) {
    const filters: Filter[] = [];
    let patch: Row | null = null;

    const run = () => {
      const rows = (db[table] ?? []).filter((r) => filters.every((f) => f(r)));
      if (patch) {
        for (const r of rows) Object.assign(r, patch);
        updates.push({ table, values: patch, ids: rows.map((r) => r.id) });
      }
      return rows;
    };

    const builder = {
      select: () => builder,
      update: (values: Row) => {
        patch = values;
        return builder;
      },
      eq: (col: string, val: unknown) => {
        filters.push((r) => r[col] === val);
        return builder;
      },
      in: (col: string, vals: unknown[]) => {
        filters.push((r) => vals.includes(r[col]));
        return builder;
      },
      maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
      then: (resolve: (v: { data: Row[]; error: null }) => unknown) =>
        Promise.resolve({ data: run().map((r) => ({ ...r })), error: null }).then(resolve),
    };
    return builder;
  }

  return { client: { from }, updates };
}
