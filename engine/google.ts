import type { LatLng } from "./types.js";

// Thin wrappers over the Google REST endpoints. fetch + apiKey are injected so the module stays
// pure and unit-testable (no global fetch, no env access here).

export const GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json";
export const PLACES_NEARBY_URL = "https://places.googleapis.com/v1/places:searchNearby";
export const PLACES_TEXT_URL = "https://places.googleapis.com/v1/places:searchText";
export const ROUTES_URL = "https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix";

const PLACES_FIELD_MASK = "places.displayName,places.formattedAddress";
const ROUTES_FIELD_MASK = "originIndex,destinationIndex,duration,distanceMeters,condition";
const NEARBY_RADIUS_M = 8047; // ~5 miles

export interface GoogleDeps {
  fetch: typeof fetch;
  apiKey: string;
}

export interface Candidate {
  displayName: string;
  /** formattedAddress — also used as the Routes waypoint. */
  address: string;
}

export type TravelMode = "DRIVE" | "WALK";

export interface MatrixElement {
  originIndex: number;
  destinationIndex: number;
  distanceMeters?: number;
  durationSec?: number;
  condition?: string;
}

/* eslint-disable @typescript-eslint/no-explicit-any */

export async function geocode(query: string, deps: GoogleDeps): Promise<LatLng> {
  // Primary: the Geocoding API.
  try {
    const url = `${GEOCODE_URL}?address=${encodeURIComponent(query)}&key=${encodeURIComponent(deps.apiKey)}`;
    const res = await deps.fetch(url);
    const data: any = await res.json();
    const loc = data?.results?.[0]?.geometry?.location;
    if (res.ok && data?.status === "OK" && loc && typeof loc.lat === "number") {
      return { lat: loc.lat, lng: loc.lng };
    }
  } catch {
    /* fall through to the Places-based fallback */
  }
  // Fallback: derive coords from Places Text Search (works when only Places is enabled on the key).
  const viaPlaces = await placesGeocode(query, deps);
  if (viaPlaces) return viaPlaces;
  throw new Error(`Geocoding failed for "${query}" (Geocoding API + Places fallback both returned no result)`);
}

async function placesGeocode(query: string, deps: GoogleDeps): Promise<LatLng | null> {
  try {
    const res = await deps.fetch(PLACES_TEXT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": deps.apiKey, "X-Goog-FieldMask": "places.location" },
      body: JSON.stringify({ textQuery: query, maxResultCount: 1 }),
    });
    const data: any = await res.json();
    const loc = data?.places?.[0]?.location;
    if (loc && typeof loc.latitude === "number") return { lat: loc.latitude, lng: loc.longitude };
  } catch {
    /* ignore */
  }
  return null;
}

function parsePlaces(data: any): Candidate[] {
  const places = Array.isArray(data?.places) ? data.places : [];
  return places
    .map((p: any): Candidate => ({ displayName: p?.displayName?.text ?? "", address: p?.formattedAddress ?? "" }))
    .filter((c: Candidate) => c.displayName && c.address);
}

export async function searchNearby(center: LatLng, includedTypes: string[], deps: GoogleDeps): Promise<Candidate[]> {
  const res = await deps.fetch(PLACES_NEARBY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": deps.apiKey, "X-Goog-FieldMask": PLACES_FIELD_MASK },
    body: JSON.stringify({
      includedTypes,
      maxResultCount: 5,
      rankPreference: "DISTANCE",
      locationRestriction: { circle: { center: { latitude: center.lat, longitude: center.lng }, radius: NEARBY_RADIUS_M } },
    }),
  });
  return parsePlaces(await res.json());
}

export async function searchText(textQuery: string, deps: GoogleDeps): Promise<Candidate[]> {
  const res = await deps.fetch(PLACES_TEXT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": deps.apiKey, "X-Goog-FieldMask": PLACES_FIELD_MASK },
    body: JSON.stringify({ textQuery, maxResultCount: 5 }),
  });
  return parsePlaces(await res.json());
}

/** ONE matrix call: single origin → many destination addresses. */
export async function computeRouteMatrix(
  origin: LatLng,
  destinationAddresses: string[],
  travelMode: TravelMode,
  deps: GoogleDeps,
): Promise<MatrixElement[]> {
  if (destinationAddresses.length === 0) return [];
  const res = await deps.fetch(ROUTES_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": deps.apiKey, "X-Goog-FieldMask": ROUTES_FIELD_MASK },
    body: JSON.stringify({
      origins: [{ waypoint: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } } }],
      destinations: destinationAddresses.map((address) => ({ waypoint: { address } })),
      travelMode,
      // routingPreference is only valid for DRIVE/TWO_WHEELER; omitting it for WALK avoids a 400.
      ...(travelMode === "DRIVE" ? { routingPreference: "TRAFFIC_UNAWARE" } : {}),
    }),
  });
  const arr: any = await res.json();
  return (Array.isArray(arr) ? arr : []).map((e: any): MatrixElement => ({
    originIndex: e.originIndex ?? 0,
    destinationIndex: e.destinationIndex,
    distanceMeters: e.distanceMeters,
    durationSec: typeof e.duration === "string" ? parseFloat(e.duration) : undefined,
    condition: e.condition,
  }));
}
