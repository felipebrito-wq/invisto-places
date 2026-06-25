import type { Group } from "./types.js";

// POI configuration — ported verbatim from the Apps Script. Do not "improve" the list.

export interface NearestPoi {
  key: string;
  label: string;
  group: Group;
  /** Places search mode. */
  mode: "searchNearby" | "searchText";
  /** searchNearby: Places (New) includedTypes. */
  includedTypes?: string[];
  /** searchText: the text query (combined with the address at call time). */
  query?: string;
}

export interface FixedPoi {
  key: string;
  label: string;
  group: Group;
  /** Routed directly to this destination string (geocoded by Routes). */
  destination: string;
}

export const NEAREST_POIS: NearestPoi[] = [
  { key: "high_school", label: "High School", group: "schools", mode: "searchText", query: "public high school" },
  { key: "middle_school", label: "Middle School", group: "schools", mode: "searchText", query: "public middle school" },
  { key: "elementary_school", label: "Elementary School", group: "schools", mode: "searchText", query: "public elementary school" },
  { key: "closest_supermarket", label: "Closest Supermarket", group: "daily_life", mode: "searchNearby", includedTypes: ["supermarket", "grocery_store"] },
  { key: "closest_park", label: "Closest Park", group: "daily_life", mode: "searchNearby", includedTypes: ["park"] },
];

export const FIXED_POIS: FixedPoi[] = [
  { key: "downtown_orlando", label: "Downtown Orlando", group: "landmarks", destination: "Downtown Orlando, FL" },
  { key: "mco_airport", label: "MCO Airport", group: "landmarks", destination: "Orlando International Airport, Orlando, FL" },
  { key: "i_4", label: "I-4", group: "landmarks", destination: "I-4 & Princeton St, Orlando, FL" },
  { key: "barnies_cafe", label: "Barnie's Cafe (Park Ave)", group: "landmarks", destination: "Barnie's Coffee, Park Avenue, Winter Park, FL" },
  { key: "lake_highland_prep", label: "Lake Highland Prep", group: "landmarks", destination: "Lake Highland Preparatory School, Orlando, FL" },
  { key: "trinity_prep", label: "Trinity Prep", group: "landmarks", destination: "Trinity Preparatory School, Winter Park, FL" },
];
