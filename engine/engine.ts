import type { RunResult, PoiResult, NA, Group } from "./types.js";
import { NEAREST_POIS, FIXED_POIS } from "./poi.js";
import {
  geocode,
  searchNearby,
  searchText,
  computeRouteMatrix,
  type Candidate,
  type MatrixElement,
  type GoogleDeps,
} from "./google.js";

export interface EngineDeps extends GoogleDeps {
  /** Injectable for deterministic ids/timestamps in tests. */
  now?: () => Date;
  genId?: () => string;
}

const NA_VALUE: NA = "N/A";
const round = (n: number, d: number): number => {
  const f = 10 ** d;
  return Math.round(n * f) / f;
};
const toMiles = (m?: number): number | NA => (typeof m === "number" ? round(m / 1609.34, 2) : NA_VALUE);
const toMinutes = (s?: number): number | NA => (typeof s === "number" ? Math.round(s / 60) : NA_VALUE);

const metric = (e?: MatrixElement) => {
  const ok = !!e && e.condition === "ROUTE_EXISTS";
  return { mi: ok ? toMiles(e!.distanceMeters) : NA_VALUE, min: ok ? toMinutes(e!.durationSec) : NA_VALUE };
};

const naPoi = (key: string, label: string, group: Group): PoiResult => ({
  key,
  label,
  group,
  resolvedName: null,
  walkMi: NA_VALUE,
  walkMin: NA_VALUE,
  driveMi: NA_VALUE,
  driveMin: NA_VALUE,
});

/**
 * Run a full proximity lookup. Mirrors the Apps Script pipeline:
 *   geocode -> per-POI Places candidates -> ONE drive tournament to pick winners
 *   -> ONE walk + ONE drive matrix over winners + fixed landmarks -> assemble.
 */
export async function runLookup(input: { address: string; zip: string }, deps: EngineDeps): Promise<RunResult> {
  const now = deps.now ?? (() => new Date());
  const genId = deps.genId ?? (() => "run_" + Math.random().toString(36).slice(2, 12));
  const address = input.address.trim();
  const zip = (input.zip || "").trim();

  // 1. Geocode the property (origin for every route below).
  const origin = await geocode(`${address}, ${zip || "Orlando, FL"}`, deps);

  // 2. Up to 5 candidates per NEAREST POI.
  const candidateLists: Candidate[][] = await Promise.all(
    NEAREST_POIS.map((poi) =>
      poi.mode === "searchNearby"
        ? searchNearby(origin, poi.includedTypes ?? [], deps)
        : searchText(`${poi.query} near ${address}, ${zip}`, deps),
    ),
  );

  // 3. Tournament: ONE driving matrix over ALL candidates; winner per POI = smallest distanceMeters.
  const flat: { poiIdx: number; cand: Candidate }[] = [];
  candidateLists.forEach((list, poiIdx) => list.forEach((cand) => flat.push({ poiIdx, cand })));
  const tourney = await computeRouteMatrix(origin, flat.map((f) => f.cand.address), "DRIVE", deps);
  const tourneyByDest = new Map<number, MatrixElement>(tourney.map((e) => [e.destinationIndex, e]));

  const winners: (Candidate | null)[] = NEAREST_POIS.map(() => null);
  const bestDist: number[] = NEAREST_POIS.map(() => Infinity);
  flat.forEach((f, destIdx) => {
    const e = tourneyByDest.get(destIdx);
    if (!e || e.condition !== "ROUTE_EXISTS" || typeof e.distanceMeters !== "number") return;
    if (e.distanceMeters < bestDist[f.poiIdx]) {
      bestDist[f.poiIdx] = e.distanceMeters;
      winners[f.poiIdx] = f.cand;
    }
  });

  // 4. Final legs: resolved nearest winners + every fixed landmark. ONE walk + ONE drive matrix.
  interface Leg {
    key: string;
    label: string;
    group: Group;
    resolvedName: string | null;
    address: string;
  }
  const legs: Leg[] = [];
  NEAREST_POIS.forEach((poi, i) => {
    const w = winners[i];
    if (w) legs.push({ key: poi.key, label: poi.label, group: poi.group, resolvedName: w.displayName, address: w.address });
  });
  FIXED_POIS.forEach((poi) =>
    legs.push({ key: poi.key, label: poi.label, group: poi.group, resolvedName: null, address: poi.destination }),
  );

  const addrs = legs.map((l) => l.address);
  const [walk, drive] = await Promise.all([
    computeRouteMatrix(origin, addrs, "WALK", deps),
    computeRouteMatrix(origin, addrs, "DRIVE", deps),
  ]);
  const walkByDest = new Map<number, MatrixElement>(walk.map((e) => [e.destinationIndex, e]));
  const driveByDest = new Map<number, MatrixElement>(drive.map((e) => [e.destinationIndex, e]));

  const byKey = new Map<string, PoiResult>();
  legs.forEach((l, i) => {
    const w = metric(walkByDest.get(i));
    const d = metric(driveByDest.get(i));
    byKey.set(l.key, {
      key: l.key,
      label: l.label,
      group: l.group,
      resolvedName: l.resolvedName,
      walkMi: w.mi,
      walkMin: w.min,
      driveMi: d.mi,
      driveMin: d.min,
    });
  });

  // 5. Assemble in display order (schools, daily_life, landmarks); fill unresolved nearest with N/A.
  const pois: PoiResult[] = [
    ...NEAREST_POIS.map((p) => byKey.get(p.key) ?? naPoi(p.key, p.label, p.group)),
    ...FIXED_POIS.map((p) => byKey.get(p.key)!),
  ];

  const resolvedCount = winners.filter(Boolean).length;
  const total = NEAREST_POIS.length;
  return {
    id: genId(),
    runAt: now().toISOString(),
    address,
    zip,
    status: resolvedCount === total ? "Complete" : "Partial",
    resolvedCount,
    total,
    pois,
  };
}
