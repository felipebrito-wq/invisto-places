// Framework-agnostic data contracts for the proximity engine.
// ZERO imports from express/react/etc. — the tech team lifts this whole dir untouched.

export type Group = "schools" | "daily_life" | "landmarks";
export type Status = "Complete" | "Partial";

/** A distance/time value that may not have resolved. */
export type NA = "N/A";

export interface PoiResult {
  /** Stable key, e.g. "high_school", "downtown_orlando". */
  key: string;
  /** Display label, e.g. "High School", "Downtown Orlando". */
  label: string;
  group: Group;
  /** Resolved place name for NEAREST pois; null for FIXED pois or when unresolved. */
  resolvedName: string | null;
  walkMi: number | NA;
  walkMin: number | NA;
  driveMi: number | NA;
  driveMin: number | NA;
}

export interface RunResult {
  id: string;
  /** ISO 8601 timestamp. */
  runAt: string;
  address: string;
  zip: string;
  status: Status;
  /** Count of NEAREST pois that resolved to a place. */
  resolvedCount: number;
  /** Total NEAREST pois attempted. */
  total: number;
  pois: PoiResult[];
}

export type RunSummary = Omit<RunResult, "pois">;

export interface LatLng {
  lat: number;
  lng: number;
}
