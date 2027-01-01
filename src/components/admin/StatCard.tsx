import React from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/**
 * One look for every number card in the admin panel.
 * Display only: pages pass the value they already compute.
 */
const TONES: Record<string, { icon: string; ring: string }> = {
  blue:    { icon: "bg-blue-50 text-blue-600",       ring: "hover:border-blue-300" },
  green:   { icon: "bg-emerald-50 text-emerald-600", ring: "hover:border-emerald-300" },
  emerald: { icon: "bg-emerald-50 text-emerald-600", ring: "hover:border-emerald-300" },
  yellow:  { icon: "bg-amber-50 text-amber-600",     ring: "hover:border-amber-300" },
  amber:   { icon: "bg-amber-50 text-amber-600",     ring: "hover:border-amber-300" },
  orange:  { icon: "bg-orange-50 text-orange-600",   ring: "hover:border-orange-300" },
  red:     { icon: "bg-rose-50 text-rose-600",       ring: "hover:border-rose-300" },
  purple:  { icon: "bg-violet-50 text-violet-600",   ring: "hover:border-violet-300" },
  indigo:  { icon: "bg-indigo-50 text-indigo-600",   ring: "hover:border-indigo-300" },
  gray:    { icon: "bg-gray-100 text-gray-600",      ring: "hover:border-gray-300" },
};

export interface StatCardProps {
  label: React.ReactNode;
  value: React.ReactNode;
  icon?: React.ElementType;
  tone?: keyof typeof TONES | string;
  loading?: boolean;
  hint?: React.ReactNode;
  /** Makes the whole card a link, e.g. to the page behind the number. */
  to?: string;
  className?: string;
}

export default function StatCard({ label, value, icon: Icon, tone = "blue", loading, hint, to, className }: StatCardProps) {
  const t = TONES[tone] ?? TONES.blue;
  const body = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500 truncate">{label}</p>
        {loading ? (
          <div className="mt-2 h-7 w-20 rounded-md bg-gray-100 animate-pulse" />
        ) : (
          <p className="mt-1.5 text-2xl font-semibold text-gray-900 tabular-nums truncate">{value}</p>
        )}
        {hint && !loading && <p className="mt-1 text-xs text-gray-500 truncate">{hint}</p>}
      </div>
      {Icon && (
        <span className={cn("h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0", t.icon)}>
          <Icon className="h-5 w-5" />
        </span>
      )}
    </div>
  );
  const base = cn(
    "block bg-white rounded-xl border border-gray-200 shadow-sm p-5 transition-all duration-150",
    to && cn("hover:shadow-md cursor-pointer", t.ring),
    className
  );
  return to ? <Link to={to} className={base}>{body}</Link> : <div className={base}>{body}</div>;
}

/** Grid that holds a row of StatCards. */
export function StatGrid({ children, cols = 4 }: { children: React.ReactNode; cols?: 2 | 3 | 4 | 5 }) {
  const map = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4", 5: "sm:grid-cols-3 lg:grid-cols-5" };
  return <div className={cn("grid grid-cols-1 gap-4 mb-6", map[cols])}>{children}</div>;
}
