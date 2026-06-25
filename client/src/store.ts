import { create } from "zustand";

export type DateFilter = "all" | "today" | "week" | "month";

// UI-only state (inputs, filters). All server data lives in TanStack Query, never here.
interface UIState {
  address: string;
  zip: string;
  search: string;
  dateFilter: DateFilter;
  setAddress: (v: string) => void;
  setZip: (v: string) => void;
  setSearch: (v: string) => void;
  setDateFilter: (v: DateFilter) => void;
}

export const useUI = create<UIState>((set) => ({
  address: "",
  zip: "",
  search: "",
  dateFilter: "all",
  setAddress: (address) => set({ address }),
  setZip: (zip) => set({ zip }),
  setSearch: (search) => set({ search }),
  setDateFilter: (dateFilter) => set({ dateFilter }),
}));

/** Translate the date-range select into an inclusive from-date (YYYY-MM-DD), today-relative. */
export function dateFilterToFrom(f: DateFilter): string | undefined {
  if (f === "all") return undefined;
  const now = new Date();
  const d = new Date(now);
  if (f === "today") {
    /* from = today */
  } else if (f === "week") {
    d.setDate(now.getDate() - 6);
  } else if (f === "month") {
    d.setDate(now.getDate() - 29);
  }
  return d.toISOString().slice(0, 10);
}
