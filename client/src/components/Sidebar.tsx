import { NavLink } from "react-router-dom";
import { MapPin, Search, History } from "lucide-react";
import { cn } from "../lib";

function NavItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-[13.5px] font-medium transition-colors",
          isActive ? "bg-accent/10 text-slate-900" : "text-slate-600 hover:bg-slate-100",
        )
      }
    >
      {({ isActive }) => (
        <>
          <span className={cn("flex", isActive ? "text-accent" : "text-slate-400")}>{icon}</span>
          {label}
        </>
      )}
    </NavLink>
  );
}

export function Sidebar() {
  return (
    <aside className="flex h-screen w-64 flex-shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="flex items-center gap-[11px] border-b border-slate-100 px-[18px] py-5">
        <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-accent text-white">
          <MapPin size={18} strokeWidth={1.6} />
        </div>
        <div>
          <div className="text-[14px] font-semibold leading-tight text-slate-900">INVISTO Places</div>
          <div className="mt-0.5 text-[10.5px] tracking-[0.08em] text-slate-400">LUIH OPS</div>
        </div>
      </div>

      <nav className="flex flex-col gap-[3px] p-3">
        <div className="px-2.5 pb-1.5 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-slate-400">
          Workspace
        </div>
        <NavItem to="/lookup" icon={<Search size={17} strokeWidth={1.6} />} label="Lookup" />
        <NavItem to="/history" icon={<History size={17} strokeWidth={1.6} />} label="History" />
      </nav>

      <div className="mt-auto border-t border-slate-100 px-[18px] py-4">
        <div className="text-[11.5px] text-slate-500">Proximity data engine</div>
        <div className="num mt-[3px] text-[11px] text-slate-300">v0.4 · internal</div>
      </div>
    </aside>
  );
}
