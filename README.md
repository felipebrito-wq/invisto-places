# INVISTO Places

Internal proximity-lookup tool for the LUIH ops team. Enter a property address → get walking +
driving distance and time to the nearest schools, supermarket/park, and a fixed set of Orlando
landmarks. Every successful lookup auto-saves to a searchable history.

This is a **runnable-locally dev build**. The tech team owns git/cloud/prod-DB/deploy/auth — this
repo deliberately ships none of those, only clean seams they drop into.

---

## Quick start

```bash
npm install
cp .env.example .env        # then set GOOGLE_MAPS_API_KEY
npm run dev                 # server (:3001) + client (:5173) together
```

Open http://localhost:5173.

### Required env (`.env`, server-side only)

| var | purpose |
|-----|---------|
| `GOOGLE_MAPS_API_KEY` | **server-side only** — never sent to the browser. |
| `PORT` | API harness port (default `3001`). |
| `DB_PATH` | SQLite file (default `data/invisto-places.db`). |

### Enable these 3 Google APIs on the key

1. **Places API (New)** — nearest-POI candidate search.
2. **Routes API** — `computeRouteMatrix` for walk/drive distance + time.
3. **Geocoding API** — turns the typed address into lat/lng.

> ℹ️ `geocode()` tries the **Geocoding API** first, then **falls back to Places Text Search** (which
> returns a `location`) when Geocoding is denied/unavailable. So a key with only Places + Routes
> still resolves lookups — enabling the Geocoding API is recommended but not strictly required.

### Scripts

| script | does |
|--------|------|
| `npm run dev` | client + API harness concurrently |
| `npm test` | engine + repository unit tests (Vitest) |
| `npm run typecheck` | `tsc --noEmit` over the whole repo |
| `npm run build` | production client bundle → `dist/` |
| `npm start` | API harness only |

---

## Architecture

```
engine/   PURE, framework-agnostic proximity engine. Zero express/react imports.
          fetch + apiKey are injected → fully unit-testable with a mocked fetch.
            types.ts    data contracts (RunResult, PoiResult, RunSummary)
            poi.ts      the NEAREST + FIXED POI config (ported verbatim)
            google.ts   thin REST wrappers (geocode / places / routes)
            engine.ts   runLookup() orchestration
server/   Disposable Node + Express + TS harness around the engine.
            repo.ts     RunsRepository interface + SqliteRunsRepository (the persistence seam)
            index.ts    POST /api/lookup, GET /api/runs, GET /api/runs/:id
client/   React + TS + Vite + Tailwind v4 + Zustand + TanStack Query + React Router v6.
```

### API

| route | body / query | returns |
|-------|--------------|---------|
| `POST /api/lookup` | `{ address, zip }` | `RunResult` (and auto-persists it) |
| `GET /api/runs` | `?q&from&to` | `RunSummary[]`, newest first |
| `GET /api/runs/:id` | — | full `RunResult` (404 if absent) |

### Proximity pipeline (`engine/engine.ts`)

1. **Geocode** `${address}, ${zip || "Orlando, FL"}` → `{lat,lng}` (Geocoding API REST).
2. **Candidates** per nearest POI (≤5 each): `places:searchNearby` (supermarket/park, ranked by
   distance, 8047 m circle) or `places:searchText` (schools). Field mask
   `places.displayName,places.formattedAddress`.
3. **Tournament** — ONE `computeRouteMatrix` (DRIVE, TRAFFIC_UNAWARE) over *all* candidates across
   all nearest POIs; per POI the winner is the smallest `distanceMeters`.
4. **Final legs** — ONE WALK + ONE DRIVE `computeRouteMatrix` over winners + every fixed landmark.
   `miles = round(m/1609.34, 2)`, `minutes = round(s/60)`, `condition !== ROUTE_EXISTS → N/A`.
5. **Assemble** `RunResult`; `resolvedCount` = nearest winners, `Complete` iff all nearest resolved.

Total Google calls per lookup: 1 geocode + 5 Places searches + 3 Routes matrices.

---

## Productionizing (the seams)

- **`/engine` is portable.** It imports nothing from Express or React and never reads `process.env`
  — `fetch` and `apiKey` are injected. Lift the whole directory into your backend unchanged; call
  `runLookup({address, zip}, { fetch, apiKey, genId })`.
- **`RunsRepository` (`server/repo.ts`) is the storage seam.** Swap `SqliteRunsRepository` for your
  DB-backed implementation of the same 3-method interface (`save` / `list` / `get`); nothing else
  touches storage.
- **The key never reaches the browser.** The client only ever calls `/api/*`; in dev, Vite proxies
  `/api` → `:3001`. No `googleapis.com` Maps request originates client-side.
- **The Express harness is disposable** — replace it (auth, real DB wiring, deploy) but keep the 3
  route contracts and the engine call.

## Deviations from the original spec

- **`node:sqlite` instead of `better-sqlite3`.** This Node build had no C toolchain (no Xcode CLT)
  and `better-sqlite3` has no Node 25 prebuilt, so it couldn't compile. `node:sqlite` (Node's
  built-in) has the same synchronous prepared-statement shape behind the identical `RunsRepository`
  interface — the swap is one import line if you prefer `better-sqlite3` later.
- **Fonts load from `fonts.googleapis.com`** (Poppins + JetBrains Mono, as the design specifies).
  That is the only `googleapis.com` reference in the client; it carries no key and is not a Maps
  request. Self-host the fonts if you need zero `googleapis.com` references.
- **Geocode falls back to Places Text Search** when the Geocoding API is denied. The spec geocodes
  via the Geocoding API; the fallback is additive (tried only on failure) so the app runs on a
  Places+Routes-only key. Remove `placesGeocode` in `engine/google.ts` for strict spec behavior.
- **History = 5 columns + search + date filter**, per this task's app structure. The richer mockup
  (9 columns, CSV export, landmark editing) is out of v1 scope here (read + re-run only).

## Out of scope (tech team owns)

Cloud, production database, migrations beyond local SQLite, deployment, CI/CD, auth/SSO. Also: the
existing Google Sheet / Apps Script, mobile layouts, and hand-editing POI results.
