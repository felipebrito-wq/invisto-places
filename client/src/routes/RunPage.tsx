import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, RotateCw } from "lucide-react";
import { api } from "../api";
import { useUI } from "../store";
import { Button, Input } from "../ui";
import { Results } from "../components/Results";

export function RunPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { setAddress, setZip } = useUI();
  const { data: run, isLoading, isError, error } = useQuery({ queryKey: ["run", id], queryFn: () => api.run(id) });

  const rerun = () => {
    if (!run) return;
    setAddress(run.address);
    setZip(run.zip);
    navigate("/lookup", { state: { autorun: true } });
  };

  return (
    <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
      <div className="border-b border-slate-200 bg-white px-7 py-4">
        <div className="mb-3 flex items-center gap-2.5">
          <span
            onClick={() => navigate("/history")}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[12.5px] text-slate-500 hover:text-accent"
          >
            <ArrowLeft size={14} strokeWidth={1.7} />
            Back to history
          </span>
          <span className="text-[12px] text-slate-300">·</span>
          <span className="text-[12.5px] text-slate-400">Viewing a saved run (read-only)</span>
        </div>
        <div className="flex items-end gap-2.5">
          <div className="min-w-0 flex-1">
            <label className="mb-1.5 block text-[11px] font-medium text-slate-500">Property address</label>
            <Input value={run?.address ?? ""} disabled readOnly className="bg-slate-50 text-slate-500" />
          </div>
          <div className="w-32 flex-shrink-0">
            <label className="mb-1.5 block text-[11px] font-medium text-slate-500">Zip</label>
            <Input mono value={run?.zip ?? ""} disabled readOnly className="bg-slate-50 text-slate-500" />
          </div>
          <Button variant="outline" onClick={rerun} disabled={!run}>
            <RotateCw size={15} strokeWidth={1.6} />
            Re-run
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-slate-50 p-7">
        {isLoading && <div className="mx-auto max-w-[920px] text-[13px] text-slate-400">Loading…</div>}
        {isError && (
          <div className="mx-auto max-w-[920px] text-[13px] text-red-600">{(error as Error).message}</div>
        )}
        {run && <Results run={run} readOnly />}
      </div>
    </div>
  );
}
