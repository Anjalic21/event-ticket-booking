import { CheckCircle2, Clock, XCircle } from "lucide-react";

export type StatusBadgeVariant =
  | "available"
  | "sold-out"
  | "started"
  | "confirmed"
  | "cancelled";

export interface StatusBadgeProps {
  status: StatusBadgeVariant;
  label?: string;
  className?: string;
}

const STATUS_STYLES: Record<
  StatusBadgeVariant,
  {
    defaultLabel: string;
    className: string;
    Icon: typeof CheckCircle2;
  }
> = {
  available: {
    defaultLabel: "Available",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    Icon: CheckCircle2,
  },
  "sold-out": {
    defaultLabel: "Sold Out",
    className: "border-red-200 bg-red-50 text-red-700",
    Icon: XCircle,
  },
  started: {
    defaultLabel: "Started",
    className: "border-slate-200 bg-slate-100 text-slate-600",
    Icon: Clock,
  },
  confirmed: {
    defaultLabel: "Confirmed",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    Icon: CheckCircle2,
  },
  cancelled: {
    defaultLabel: "Cancelled",
    className: "border-slate-200 bg-slate-100 text-slate-600",
    Icon: XCircle,
  },
};

export function StatusBadge({
  status,
  label,
  className = "",
}: StatusBadgeProps) {
  const config = STATUS_STYLES[status];
  const Icon = config.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.className} ${className}`.trim()}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label ?? config.defaultLabel}</span>
    </span>
  );
}
