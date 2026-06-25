import { describe, it, expect } from "vitest";
import { runLookup } from "./engine.js";
import type { EngineDeps } from "./engine.js";

// ---- mocked Google backends ---------------------------------------------------
// Distances keyed by the waypoint address the engine routes to. Missing mode = no route.
type Leg = { meters: number; sec: number };
const TABLE: Record<string, { DRIVE?: Leg; WALK?: Leg }> = {
  // nearest candidates (tournament routes these by DRIVE distance to pick winners)
  PUBLIX_CP: { DRIVE: { meters: 1287, sec: 180 }, WALK: { meters: 966, sec: 780 } },
  WHOLEFOODS: { DRIVE: { meters: 5000, sec: 600 }, WALK: { meters: 4800, sec: 3600 } },
  EDGEWATER_HS: { DRIVE: { meters: 2000, sec: 300 }, WALK: { meters: 1770, sec: 1380 } },
  CPMS: { DRIVE: { meters: 1500, sec: 240 }, WALK: { meters: 1448, sec: 1140 } },
  LAKE_SILVER_ES: { DRIVE: { meters: 800, sec: 180 }, WALK: { meters: 644, sec: 480 } },
  DARTMOUTH_PARK: { DRIVE: { meters: 640, sec: 120 }, WALK: { meters: 483, sec: 360 } },
  // fixed destinations
  "Downtown Orlando, FL": { DRIVE: { meters: 4990, sec: 540 }, WALK: { meters: 4500, sec: 3120 } },
  "Orlando International Airport, Orlando, FL": { DRIVE: { meters: 23000, sec: 1440 }, WALK: { meters: 22000, sec: 18000 } },
  // I-4: drivable but NO pedestrian route -> WALK is N/A, DRIVE resolves
  "I-4 & Princeton St, Orlando, FL": { DRIVE: { meters: 3200, sec: 360 } },
  "Barnie's Coffee, Park Avenue, Winter Park, FL": { DRIVE: { meters: 7000, sec: 660 }, WALK: { meters: 6800, sec: 5400 } },
  "Lake Highland Preparatory School, Orlando, FL": { DRIVE: { meters: 3500, sec: 420 }, WALK: { meters: 3200, sec: 2520 } },
  "Trinity Preparatory School, Winter Park, FL": { DRIVE: { meters: 18000, sec: 1260 }, WALK: { meters: 17000, sec: 13800 } },
};

function place(text: string, formattedAddress: string) {
  return { displayName: { text, languageCode: "en" }, formattedAddress };
}

// Candidates returned per Places query. Schools (searchText) keyed by query text; daily-life
// (searchNearby) keyed by includedTypes.
function makeFetch(opts: { emptyElementary?: boolean } = {}): EngineDeps["fetch"] {
  const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => data } as Response);

  return ((url: string, init?: RequestInit) => {
    const u = String(url);
    if (u.includes("/maps/api/geocode/json")) {
      return json({ status: "OK", results: [{ geometry: { location: { lat: 28.57, lng: -81.39 } } }] });
    }
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    if (u.includes("places:searchText")) {
      const q: string = body.textQuery || "";
      if (q.includes("high school")) return json({ places: [place("Edgewater High School", "EDGEWATER_HS")] });
      if (q.includes("middle school")) return json({ places: [place("College Park Middle School", "CPMS")] });
      if (q.includes("elementary school")) {
        return json(opts.emptyElementary ? {} : { places: [place("Lake Silver Elementary School", "LAKE_SILVER_ES")] });
      }
      return json({ places: [] });
    }
    if (u.includes("places:searchNearby")) {
      const types: string[] = body.includedTypes || [];
      if (types.includes("supermarket")) {
        return json({ places: [place("Publix Super Market at College Park", "PUBLIX_CP"), place("Whole Foods Market", "WHOLEFOODS")] });
      }
      if (types.includes("park")) return json({ places: [place("Dartmouth Park", "DARTMOUTH_PARK")] });
      return json({ places: [] });
    }
    if (u.includes("computeRouteMatrix")) {
      const mode: "DRIVE" | "WALK" = body.travelMode;
      const dests: { waypoint: { address?: string } }[] = body.destinations;
      const out = dests.map((d, i) => {
        const addr = d.waypoint.address || "";
        const leg = TABLE[addr]?.[mode];
        if (!leg) return { originIndex: 0, destinationIndex: i, condition: "ROUTE_NOT_FOUND" };
        return { originIndex: 0, destinationIndex: i, distanceMeters: leg.meters, duration: `${leg.sec}s`, condition: "ROUTE_EXISTS" };
      });
      return json(out);
    }
    throw new Error("unexpected fetch: " + u);
  }) as EngineDeps["fetch"];
}

const deps = (f: EngineDeps["fetch"]): EngineDeps => ({
  fetch: f,
  apiKey: "test-key",
  now: () => new Date("2026-06-24T13:42:00Z"),
  genId: () => "run_test",
});

describe("runLookup", () => {
  it("resolves the nearest supermarket to its display name with walk+drive mi/min (acceptance #1)", async () => {
    const res = await runLookup({ address: "803 Yates St", zip: "32804" }, deps(makeFetch()));
    const sm = res.pois.find((p) => p.key === "closest_supermarket")!;
    expect(sm.resolvedName).toBe("Publix Super Market at College Park"); // smallest-distance candidate wins
    expect(sm.walkMi).toBe(0.6);
    expect(sm.walkMin).toBe(13);
    expect(sm.driveMi).toBe(0.8);
    expect(sm.driveMin).toBe(3);
  });

  it("marks status Complete and resolvedCount == total when every nearest POI resolves", async () => {
    const res = await runLookup({ address: "803 Yates St", zip: "32804" }, deps(makeFetch()));
    expect(res.resolvedCount).toBe(5);
    expect(res.total).toBe(5);
    expect(res.status).toBe("Complete");
    expect(res.id).toBe("run_test");
    expect(res.runAt).toBe("2026-06-24T13:42:00.000Z");
  });

  it("renders a POI with no route as N/A while the rest of the run completes (acceptance #5)", async () => {
    const res = await runLookup({ address: "803 Yates St", zip: "32804" }, deps(makeFetch()));
    const i4 = res.pois.find((p) => p.key === "i_4")!;
    expect(i4.walkMi).toBe("N/A"); // no pedestrian route
    expect(i4.walkMin).toBe("N/A");
    expect(i4.driveMi).not.toBe("N/A"); // drive leg still resolves
    const dt = res.pois.find((p) => p.key === "downtown_orlando")!;
    expect(dt.driveMin).toBe(9); // 540s -> 9 min, run still complete
  });

  it("leaves an unresolvable nearest POI null + N/A and flips status to Partial (acceptance)", async () => {
    const res = await runLookup({ address: "803 Yates St", zip: "32804" }, deps(makeFetch({ emptyElementary: true })));
    const es = res.pois.find((p) => p.key === "elementary_school")!;
    expect(es.resolvedName).toBeNull();
    expect(es.walkMi).toBe("N/A");
    expect(es.driveMi).toBe("N/A");
    expect(res.resolvedCount).toBe(4);
    expect(res.status).toBe("Partial");
  });

  it("rounds miles to 2 decimals and minutes to whole numbers", async () => {
    const res = await runLookup({ address: "803 Yates St", zip: "32804" }, deps(makeFetch()));
    const i4 = res.pois.find((p) => p.key === "i_4")!;
    // 3200 / 1609.34 = 1.988... -> 1.99
    expect(i4.driveMi).toBe(1.99);
    expect(i4.driveMin).toBe(6); // 360s
  });

  it("throws when geocoding fails", async () => {
    const f = ((url: string) => {
      if (String(url).includes("geocode")) return Promise.resolve({ ok: true, status: 200, json: async () => ({ status: "ZERO_RESULTS", results: [] }) } as Response);
      throw new Error("should not reach");
    }) as EngineDeps["fetch"];
    await expect(runLookup({ address: "nowhere", zip: "" }, deps(f))).rejects.toThrow(/geocod/i);
  });

  it("includes all 11 POIs (5 nearest + 6 fixed) in group order", async () => {
    const res = await runLookup({ address: "803 Yates St", zip: "32804" }, deps(makeFetch()));
    expect(res.pois).toHaveLength(11);
    expect(res.pois.filter((p) => p.group === "schools")).toHaveLength(3);
    expect(res.pois.filter((p) => p.group === "daily_life")).toHaveLength(2);
    expect(res.pois.filter((p) => p.group === "landmarks")).toHaveLength(6);
  });
});
