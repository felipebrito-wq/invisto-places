import { describe, it, expect } from "vitest";
import { SqliteRunsRepository } from "./repo.js";
import type { RunResult } from "../engine/types.js";

function run(over: Partial<RunResult> & { id: string; runAt: string; address: string; zip: string }): RunResult {
  return {
    status: "Complete",
    resolvedCount: 5,
    total: 5,
    pois: [{ key: "k", label: "L", group: "schools", resolvedName: "X", walkMi: 0.5, walkMin: 10, driveMi: 0.6, driveMin: 3 }],
    ...over,
  };
}

const repo = () => new SqliteRunsRepository(":memory:");

describe("SqliteRunsRepository", () => {
  it("round-trips a full run (with pois) through save + get", () => {
    const r = repo();
    const saved = run({ id: "r1", runAt: "2026-06-24T13:00:00.000Z", address: "803 Yates St", zip: "32804" });
    r.save(saved);
    expect(r.get("r1")).toEqual(saved);
    expect(r.get("missing")).toBeNull();
  });

  it("lists summaries (no pois) newest first", () => {
    const r = repo();
    r.save(run({ id: "a", runAt: "2026-06-20T10:00:00.000Z", address: "Old", zip: "1" }));
    r.save(run({ id: "b", runAt: "2026-06-24T10:00:00.000Z", address: "New", zip: "2" }));
    const list = r.list();
    expect(list.map((x) => x.id)).toEqual(["b", "a"]);
    expect((list[0] as Record<string, unknown>).pois).toBeUndefined();
  });

  it("filters by case-insensitive address/zip substring", () => {
    const r = repo();
    r.save(run({ id: "a", runAt: "2026-06-24T10:00:00.000Z", address: "803 Yates St, Orlando", zip: "32804" }));
    r.save(run({ id: "b", runAt: "2026-06-23T10:00:00.000Z", address: "1420 Alberta St", zip: "32789" }));
    expect(r.list({ q: "yates" }).map((x) => x.id)).toEqual(["a"]);
    expect(r.list({ q: "32789" }).map((x) => x.id)).toEqual(["b"]);
    expect(r.list({ q: "st" }).map((x) => x.id)).toEqual(["a", "b"]);
  });

  it("filters by date range (inclusive, on the date portion)", () => {
    const r = repo();
    r.save(run({ id: "jun18", runAt: "2026-06-18T10:00:00.000Z", address: "A", zip: "1" }));
    r.save(run({ id: "jun24", runAt: "2026-06-24T23:30:00.000Z", address: "B", zip: "2" }));
    expect(r.list({ from: "2026-06-24" }).map((x) => x.id)).toEqual(["jun24"]);
    expect(r.list({ to: "2026-06-18" }).map((x) => x.id)).toEqual(["jun18"]);
    expect(r.list({ from: "2026-06-18", to: "2026-06-24" }).map((x) => x.id)).toEqual(["jun24", "jun18"]);
  });
});
