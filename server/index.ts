import express from "express";
import { randomUUID } from "node:crypto";
import { runLookup } from "../engine/engine.js";
import { SqliteRunsRepository } from "./repo.js";

// Disposable dev harness around the portable /engine module. The tech team replaces this
// (auth, real DB, deploy) — the only contracts that matter are the 3 routes and RunsRepository.

const PORT = Number(process.env.PORT) || 3001;
const API_KEY = process.env.GOOGLE_MAPS_API_KEY ?? "";
const repo = new SqliteRunsRepository(process.env.DB_PATH || "data/invisto-places.db");

const app = express();
app.use(express.json());

app.post("/api/lookup", async (req, res) => {
  const address = String(req.body?.address ?? "").trim();
  const zip = String(req.body?.zip ?? "").trim();
  if (!address) return res.status(400).json({ error: "address is required" });
  if (!API_KEY) return res.status(500).json({ error: "GOOGLE_MAPS_API_KEY is not set on the server" });
  try {
    const run = await runLookup(
      { address, zip },
      { fetch: globalThis.fetch, apiKey: API_KEY, genId: () => randomUUID() },
    );
    repo.save(run); // auto-persist every successful run — no manual save
    res.json(run);
  } catch (e) {
    res.status(502).json({ error: e instanceof Error ? e.message : String(e) });
  }
});

app.get("/api/runs", (req, res) => {
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
  res.json(repo.list({ q: str(req.query.q), from: str(req.query.from), to: str(req.query.to) }));
});

app.get("/api/runs/:id", (req, res) => {
  const run = repo.get(req.params.id);
  if (!run) return res.status(404).json({ error: "run not found" });
  res.json(run);
});

app.listen(PORT, () => console.log(`[invisto] API harness on http://localhost:${PORT}`));
