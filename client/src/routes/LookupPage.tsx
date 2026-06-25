import { useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CornerDownLeft, MapPin, ArrowRight, Loader2 } from "lucide-react";
import { api } from "../api";
import { useUI } from "../store";
import { Button, Input } from "../ui";
import { Results, formatRunAt } from "../components/Results";

function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 border-t border-slate-100 px-4 py-[14px]">
      <div className="flex-1">
        <div className="shimmer h-[13px] w-[150px] rounded" />
        <div className="shimmer mt-[9px] h-[11px] w-[220px] rounded" />
      </div>
      <div className="shimmer h-12 w-[150px] rounded-lg" />
      <div className="shimmer h-12 w-[150px] rounded-lg" />
    </div>
  );
}

function Running({ address, zip }: { address: string; zip: string }) {
  const sections = [3, 2, 6];
  return (
    <div className="mx-auto max-w-[920px]">
      <div className="mb-[18px] flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white px-[18px] py-[15px]">
        <span className="flex text-accent" style={{ animation: "spin 0.8s linear infinite" }}>
          <Loader2 size={20} strokeWidth={2} />
        </span>
        <div>
          <div className="text-[14px] font-medium text-slate-900">Resolving nearest places… routing distances…</div>
          <div className="num mt-[3px] text-[12px] text-slate-400">
            {address}
            {zip ? ` · ${zip}` : ""}
          </div>
        </div>
      </div>
      {sections.map((n, i) => (
        <div key={i} className="mb-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="px-4 py-[13px]">
            <div className="shimmer h-[11px] w-[118px] rounded" />
          </div>
          {Array.from({ length: n }).map((_, j) => (
            <SkeletonRow key={j} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Empty() {
  const navigate = useNavigate();
  const { data: recent } = useQuery({ queryKey: ["runs"], queryFn: () => api.runs() });
  const top3 = (recent ?? []).slice(0, 3);
  return (
    <div className="mx-auto max-w-[900px]">
      <div className="px-6 pb-11 pt-14 text-center">
        <div className="mb-[18px] inline-flex h-14 w-14 items-center justify-center rounded-[14px] bg-accent/10 text-accent">
          <MapPin size={26} strokeWidth={1.5} />
        </div>
        <h2 className="m-0 text-[19px] font-semibold text-slate-900">Run a proximity lookup</h2>
        <p className="mx-auto mt-2.5 max-w-[420px] text-[13.5px] leading-[1.55] text-slate-500">
          Enter a property address above and press Run distances. Every lookup auto-saves to history.
        </p>
      </div>

      <div className="mb-3.5 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-slate-400">Recent runs</span>
        <span
          onClick={() => navigate("/history")}
          className="inline-flex cursor-pointer items-center gap-1 text-[12.5px] font-medium text-accent"
        >
          View all
          <ArrowRight size={14} strokeWidth={1.7} />
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {top3.length === 0 && (
          <div className="col-span-3 rounded-[10px] border border-slate-200 bg-white px-4 py-6 text-center text-[13px] text-slate-400">
            No runs yet — your first lookup will show up here.
          </div>
        )}
        {top3.map((r) => (
          <div
            key={r.id}
            onClick={() => navigate(`/runs/${r.id}`)}
            className="cursor-pointer rounded-[10px] border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="num text-[11px] text-slate-400">{formatRunAt(r.runAt)}</span>
              <span
                className={
                  "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-medium " +
                  (r.status === "Complete" ? "bg-accent/10 text-accent" : "bg-amber-500/10 text-amber-700")
                }
              >
                <span className={"h-[5px] w-[5px] rounded-full " + (r.status === "Complete" ? "bg-accent" : "bg-amber-500")} />
                {r.status}
              </span>
            </div>
            <div className="mt-2.5 text-[13.5px] font-medium text-slate-900">{r.address}</div>
            <div className="mt-[3px] text-[12px] text-slate-500">
              <span className="num">{r.zip || "—"}</span> · <span className="num">{r.resolvedCount}/{r.total}</span> resolved
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LookupPage() {
  const { address, zip, setAddress, setZip } = useUI();
  const qc = useQueryClient();
  const location = useLocation();
  const firedAutorun = useRef(false);

  const lookup = useMutation({
    mutationFn: () => api.lookup(address.trim(), zip.trim()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["runs"] }),
  });

  const run = () => {
    if (!address.trim() || lookup.isPending) return;
    lookup.mutate();
  };

  // Re-run navigates here with { autorun: true } after seeding address/zip into the store.
  useEffect(() => {
    if ((location.state as { autorun?: boolean } | null)?.autorun && !firedAutorun.current && address.trim()) {
      firedAutorun.current = true;
      lookup.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") run();
  };

  return (
    <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
      {/* input bar */}
      <div className="border-b border-slate-200 bg-white px-7 py-4">
        <div className="flex items-end gap-2.5">
          <div className="min-w-0 flex-1">
            <label className="mb-1.5 block text-[11px] font-medium text-slate-500">Property address</label>
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onKeyDown={onKey}
              placeholder="803 Yates St, Orlando, FL"
            />
          </div>
          <div className="w-32 flex-shrink-0">
            <label className="mb-1.5 block text-[11px] font-medium text-slate-500">Zip</label>
            <Input mono value={zip} onChange={(e) => setZip(e.target.value)} onKeyDown={onKey} placeholder="32804" />
          </div>
          <Button onClick={run} disabled={!address.trim() || lookup.isPending}>
            Run distances
            <span className="ml-1 inline-flex items-center gap-1 border-l border-white/30 pl-2.5 text-[11px] opacity-80">
              <CornerDownLeft size={12} strokeWidth={1.7} />
              Enter
            </span>
          </Button>
        </div>
        {lookup.isError && (
          <div className="mt-2.5 text-[12.5px] text-red-600">{(lookup.error as Error).message}</div>
        )}
      </div>

      {/* body */}
      <div className="flex-1 overflow-auto bg-slate-50 p-7">
        {lookup.isPending ? (
          <Running address={address.trim() || "—"} zip={zip.trim()} />
        ) : lookup.data ? (
          <Results run={lookup.data} readOnly={false} />
        ) : (
          <Empty />
        )}
      </div>
    </div>
  );
}
