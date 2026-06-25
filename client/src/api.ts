import type { RunResult, RunSummary } from "@engine/types";

export type { RunResult, RunSummary, PoiResult, Group, Status } from "@engine/types";

// The browser talks ONLY to /api/* (proxied to the server harness). The Google key never leaves
// the server — no googleapis.com request originates here.

async function unwrap<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export interface RunFilter {
  q?: string;
  from?: string;
  to?: string;
}

export const api = {
  lookup: (address: string, zip: string): Promise<RunResult> =>
    fetch("/api/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address, zip }),
    }).then(unwrap<RunResult>),

  runs: (filter: RunFilter = {}): Promise<RunSummary[]> => {
    const qs = new URLSearchParams();
    if (filter.q) qs.set("q", filter.q);
    if (filter.from) qs.set("from", filter.from);
    if (filter.to) qs.set("to", filter.to);
    const s = qs.toString();
    return fetch("/api/runs" + (s ? `?${s}` : "")).then(unwrap<RunSummary[]>);
  },

  run: (id: string): Promise<RunResult> => fetch(`/api/runs/${id}`).then(unwrap<RunResult>),
};
