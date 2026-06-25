import { MapPin, Footprints, Car, Check } from "lucide-react";
import type { PoiResult, RunResult } from "../api";
import { cn, isNA } from "../lib";

const SHORT_WALK_MI = 0.5;

const GROUPS: { key: PoiResult["group"]; label: string }[] = [
  { key: "schools", label: "Schools" },
  { key: "daily_life", label: "Daily Life" },
  { key: "landmarks", label: "Landmarks & Commute" },
];

export function formatRunAt(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(d);
  return `${date} · ${time}`;
}

function MetricChip({ kind, mi, min }: { kind: "walk" | "drive"; mi: number | "N/A"; min: number | "N/A" }) {
  const walk = kind === "walk";
  const na = isNA(mi) && isNA(min);
  return (
    <div
      className={cn(
        "relative w-[150px] flex-shrink-0 rounded-lg border px-[11px] py-2",
        walk ? "border-accent/40 bg-accent/[0.05]" : "border-slate-200 bg-slate-50",
      )}
    >
      <div className="mb-1 flex items-center gap-1.5">
        <span className={cn("flex", walk ? "text-accent" : "text-slate-500")}>
          {walk ? <Footprints size={13} strokeWidth={1.7} /> : <Car size={13} strokeWidth={1.6} />}
        </span>
        <span
          className={cn(
            "text-[9.5px] font-semibold tracking-[0.08em]",
            walk ? "text-accent" : "text-slate-500",
          )}
        >
          {walk ? "WALK" : "DRIVE"}
        </span>
      </div>
      {na ? (
        <div className="num text-[13px] text-slate-400">N/A</div>
      ) : (
        <div className={cn("text-[13px]", walk ? "text-slate-900" : "text-slate-700")}>
          <span className="num font-medium">{mi}</span>
          <span className="text-[11px] text-slate-400"> mi</span>
          <span className="text-slate-300"> · </span>
          <span className="num font-medium">{min}</span>
          <span className="text-[11px] text-slate-400"> min</span>
        </div>
      )}
    </div>
  );
}

function PoiRow({ poi }: { poi: PoiResult }) {
  const hero = !isNA(poi.walkMi) && poi.walkMi < SHORT_WALK_MI;
  return (
    <div className="relative flex items-center gap-4 border-t border-slate-100 px-4 py-[13px]">
      {hero && (
        <>
          <div className="pointer-events-none absolute inset-0 bg-accent/[0.04]" />
          <div className="absolute bottom-0 left-0 top-0 w-[3px] bg-accent" />
        </>
      )}
      <div className="relative min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-medium text-slate-900">{poi.label}</span>
          {hero && (
            <span className="inline-flex items-center rounded-full bg-accent/[0.12] px-[7px] py-0.5 text-[10.5px] font-semibold text-accent">
              Short walk
            </span>
          )}
        </div>
        {poi.resolvedName && (
          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[12.5px] text-slate-500">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
            <span className="truncate">{poi.resolvedName}</span>
          </div>
        )}
      </div>
      <MetricChip kind="walk" mi={poi.walkMi} min={poi.walkMin} />
      <MetricChip kind="drive" mi={poi.driveMi} min={poi.driveMin} />
    </div>
  );
}

function StatusChip({ status }: { status: RunResult["status"] }) {
  const complete = status === "Complete";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium",
        complete ? "bg-accent/10 text-accent" : "bg-amber-500/10 text-amber-700",
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", complete ? "bg-accent" : "bg-amber-500")} />
      {status}
    </span>
  );
}

export function Results({ run, readOnly }: { run: RunResult; readOnly: boolean }) {
  return (
    <div className="mx-auto max-w-[920px]">
      {/* header strip */}
      <div className="mb-4 flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-[18px]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex text-accent">
              <MapPin size={18} strokeWidth={1.6} />
            </span>
            <span className="text-[17px] font-semibold text-slate-900">{run.address}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3.5 text-[12.5px] text-slate-500">
            <span>
              Zip <span className="num text-slate-700">{run.zip || "—"}</span>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              Run <span className="num text-slate-700">{formatRunAt(run.runAt)}</span>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              <span className="num font-semibold text-accent">
                {run.resolvedCount}/{run.total}
              </span>{" "}
              resolved
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2.5">
          <StatusChip status={run.status} />
          {readOnly ? (
            <span className="text-[11.5px] text-slate-400">Saved run</span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-white px-2.5 py-1 text-[11.5px] font-medium text-accent">
              <Check size={13} strokeWidth={2.2} />
              Auto-saved to history
            </span>
          )}
        </div>
      </div>

      {/* legend */}
      <div className="mb-3.5 flex items-center gap-4 text-[11.5px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[9px] w-[9px] rounded-[3px] border border-accent/40 bg-accent/[0.05]" />
          Walk
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-[9px] w-[9px] rounded-[3px] border border-slate-200 bg-slate-50" />
          Drive
        </span>
        <span className="text-slate-300">·</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-[3px] rounded-sm bg-accent" />
          Short walk under ½ mi
        </span>
      </div>

      {/* sections */}
      {GROUPS.map((g) => {
        const rows = run.pois.filter((p) => p.group === g.key);
        if (!rows.length) return null;
        return (
          <div key={g.key} className="mb-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="bg-slate-50 px-4 py-[11px]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                {g.label}
              </span>
            </div>
            {rows.map((p) => (
              <PoiRow key={p.key} poi={p} />
            ))}
          </div>
        );
      })}
    </div>
  );
}
