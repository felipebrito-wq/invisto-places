import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a distance/time value: numbers render in mono, "N/A" stays muted text. */
export const isNA = (v: number | "N/A"): v is "N/A" => v === "N/A";
