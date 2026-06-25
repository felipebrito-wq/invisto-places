import { describe, it, expect } from "vitest";
import { geocode, type GoogleDeps } from "./google.js";

const mk = (handler: (u: string, init?: RequestInit) => unknown): GoogleDeps["fetch"] =>
  ((u: string, init?: RequestInit) =>
    Promise.resolve({ ok: true, status: 200, json: async () => handler(String(u), init) } as Response)) as GoogleDeps["fetch"];

const deps = (f: GoogleDeps["fetch"]): GoogleDeps => ({ fetch: f, apiKey: "k" });

describe("geocode", () => {
  it("uses the Geocoding API when it returns OK", async () => {
    const f = mk((u) => {
      if (u.includes("/geocode/")) return { status: "OK", results: [{ geometry: { location: { lat: 1.1, lng: 2.2 } } }] };
      throw new Error("Places should not be called");
    });
    expect(await geocode("x", deps(f))).toEqual({ lat: 1.1, lng: 2.2 });
  });

  it("falls back to Places Text Search when the Geocoding API is denied", async () => {
    const f = mk((u) => {
      if (u.includes("/geocode/")) return { status: "REQUEST_DENIED", results: [] };
      if (u.includes("places:searchText")) return { places: [{ location: { latitude: 3.3, longitude: 4.4 }, formattedAddress: "A" }] };
      throw new Error("unexpected");
    });
    expect(await geocode("x", deps(f))).toEqual({ lat: 3.3, lng: 4.4 });
  });

  it("throws when both the Geocoding API and the Places fallback fail", async () => {
    const f = mk((u) => {
      if (u.includes("/geocode/")) return { status: "REQUEST_DENIED", results: [] };
      return {}; // places: no results
    });
    await expect(geocode("nowhere", deps(f))).rejects.toThrow(/geocod/i);
  });
});
