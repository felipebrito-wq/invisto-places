import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, MapPin, ChevronDown } from "lucide-react";
import { api } from "../api";
import { useUI, dateFilterToFrom, type DateFilter } from "../store";
import { Input } from "../ui";
import { formatRunAt } from "../components/Results";

const COLS = "170px minmax(180px,1fr) 90px 90px 120px";
const DATE_OPTIONS: { v: DateFilter; l: string }[] = [
  { v: "all", l: "All time" },
  { v: "today", l: "Today" },
  { v: "week", l: "This week" },
  { v: "month", l: "This month" },
];

function HeaderCell({ children }: { children: React.ReactNode }) {
  return (
    <span className="whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.05em] text-slate-400">
      {children}
    </span>
  );
}

export function HistoryPage() {
  const navigate = useNavigate();
  const { search, setSearch, dateFilter, setDateFilter } = useUI();
  const from = dateFilterToFrom(dateFilter);
  const { data: runs = [] } = useQuery({
    queryKey: ["runs", { q: search, from }],
    queryFn: () => api.runs({ q: search.trim() || undefined, from }),
  });

  return (
    <div className="h-screen min-w-0 flex-1 overflow-auto bg-slate-50">
      <div className="px-7 pt-[26px]">
        <h1 className="m-0 text-[20px] font-semibold text-slate-900">History</h1>
        <p className="mt-1.5 text-[13px] text-slate-500">
          Every property the team has consulted, newest first. Open a run to view its saved results.
        </p>
      </div>

      <div className="px-7 py-5">
        <div className="mb-3.5 flex items-center gap-2.5">
          <div className="relative w-[340px]">
            <span className="absolute left-3 top-1/2 flex -translate-y-1/2 text-slate-400">
              <Search size={15} strokeWidth={1.7} />
            </span>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by address or zip"
              className="h-[38px] pl-[35px] text-[13.5px]"
            />
          </div>
          <div className="relative">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilter)}
              className="h-[38px] cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-9 text-[13.5px] text-slate-700 outline-none focus:border-accent focus:ring-[3px] focus:ring-accent/15"
            >
              {DATE_OPTIONS.map((o) => (
                <option key={o.v} value={o.v}>
                  {o.l}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-2.5 top-1/2 flex -translate-y-1/2 text-slate-400">
              <ChevronDown size={15} strokeWidth={1.7} />
            </span>
          </div>
          <span className="num ml-auto text-[12px] text-slate-400">
            {runs.length} {runs.length === 1 ? "run" : "runs"}
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <div className="min-w-[700px]">
              <div
                className="grid items-center border-b border-slate-200 bg-slate-50 px-4 py-2.5"
                style={{ gridTemplateColumns: COLS }}
              >
                <HeaderCell>Run at</HeaderCell>
                <HeaderCell>Address</HeaderCell>
                <HeaderCell>Zip</HeaderCell>
                <HeaderCell>Resolved</HeaderCell>
                <HeaderCell>Status</HeaderCell>
              </div>

              {runs.map((r) => (
                <div
                  key={r.id}
                  onClick={() => navigate(`/runs/${r.id}`)}
                  className="grid cursor-pointer items-center border-t border-slate-100 px-4 py-2.5 hover:bg-slate-50"
                  style={{ gridTemplateColumns: COLS }}
                >
                  <span className="num text-[11.5px] text-slate-500">{formatRunAt(r.runAt)}</span>
                  <span className="flex min-w-0 items-center gap-2 pr-3">
                    <MapPin size={14} strokeWidth={1.7} className="flex-shrink-0 text-slate-300" />
                    <span className="truncate text-[13px] font-medium text-slate-900">{r.address}</span>
                  </span>
                  <span className="num text-[12px] text-slate-700">{r.zip || "—"}</span>
                  <span className="num text-[12px] text-slate-700">
                    {r.resolvedCount}/{r.total}
                  </span>
                  <span>
                    <span
                      className={
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium " +
                        (r.status === "Complete" ? "bg-accent/10 text-accent" : "bg-amber-500/10 text-amber-700")
                      }
                    >
                      <span className={"h-[5px] w-[5px] rounded-full " + (r.status === "Complete" ? "bg-accent" : "bg-amber-500")} />
                      {r.status}
                    </span>
                  </span>
                </div>
              ))}

              {runs.length === 0 && (
                <div className="px-4 py-12 text-center text-[13px] text-slate-400">No results.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
