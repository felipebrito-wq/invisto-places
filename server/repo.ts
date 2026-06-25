import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createRequire } from "node:module";
import type { RunResult, RunSummary } from "../engine/types.js";

// ponytail: load node:sqlite via createRequire — vitest's bundled Vite predates this builtin and
// rewrites the import specifier to an unimportable "sqlite". A runtime require dodges that and
// works identically under tsx. Drop this for a plain top-level import once vitest catches up.
type DatabaseSyncCtor = new (path: string) => {
  exec(sql: string): void;
  prepare(sql: string): { run(...p: unknown[]): unknown; all(...p: unknown[]): unknown[]; get(...p: unknown[]): unknown };
};
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as { DatabaseSync: DatabaseSyncCtor };

export interface ListFilter {
  /** Case-insensitive substring match on address + zip. */
  q?: string;
  /** Inclusive lower bound, YYYY-MM-DD (compared against the run's date). */
  from?: string;
  /** Inclusive upper bound, YYYY-MM-DD. */
  to?: string;
}

/**
 * The persistence seam. The production team swaps this one class for their own DB-backed
 * implementation; nothing else in the app touches storage. Keep the interface small.
 */
export interface RunsRepository {
  save(run: RunResult): void;
  /** Summaries (no pois), newest first. */
  list(filter?: ListFilter): RunSummary[];
  get(id: string): RunResult | null;
}

interface Row {
  id: string;
  run_at: string;
  address: string;
  zip: string;
  status: string;
  resolved_count: number;
  total: number;
  pois: string;
}

const toSummary = (r: Row): RunSummary => ({
  id: r.id,
  runAt: r.run_at,
  address: r.address,
  zip: r.zip,
  status: r.status as RunSummary["status"],
  resolvedCount: r.resolved_count,
  total: r.total,
});

// ponytail: node:sqlite (Node built-in) instead of better-sqlite3 — same synchronous
// prepared-statement shape, zero native build. Swap is one import line if prebuilds return.
export class SqliteRunsRepository implements RunsRepository {
  private db: InstanceType<DatabaseSyncCtor>;

  constructor(path = "data/invisto-places.db") {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS runs (
        id TEXT PRIMARY KEY,
        run_at TEXT NOT NULL,
        address TEXT NOT NULL,
        zip TEXT NOT NULL,
        status TEXT NOT NULL,
        resolved_count INTEGER NOT NULL,
        total INTEGER NOT NULL,
        pois TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_runs_run_at ON runs(run_at DESC);
    `);
  }

  save(run: RunResult): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO runs (id, run_at, address, zip, status, resolved_count, total, pois)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(run.id, run.runAt, run.address, run.zip, run.status, run.resolvedCount, run.total, JSON.stringify(run.pois));
  }

  list(filter: ListFilter = {}): RunSummary[] {
    const where: string[] = [];
    const params: string[] = [];
    if (filter.q) {
      where.push("(lower(address) LIKE ? OR lower(zip) LIKE ?)");
      const like = `%${filter.q.toLowerCase()}%`;
      params.push(like, like);
    }
    if (filter.from) {
      where.push("substr(run_at, 1, 10) >= ?");
      params.push(filter.from);
    }
    if (filter.to) {
      where.push("substr(run_at, 1, 10) <= ?");
      params.push(filter.to);
    }
    const sql =
      "SELECT * FROM runs" +
      (where.length ? " WHERE " + where.join(" AND ") : "") +
      " ORDER BY run_at DESC";
    return (this.db.prepare(sql).all(...params) as unknown as Row[]).map(toSummary);
  }

  get(id: string): RunResult | null {
    const r = this.db.prepare("SELECT * FROM runs WHERE id = ?").get(id) as unknown as Row | undefined;
    if (!r) return null;
    return { ...toSummary(r), pois: JSON.parse(r.pois) };
  }
}
