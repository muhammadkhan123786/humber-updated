import { RiderLiveStatus, RiderMgmtSummary } from "../types/riderMgmt";
import { RIDER_CARD, RIDER_H3, RIDER_SUB } from "./riderUi";

interface Props {
  summary?: RiderMgmtSummary | null;
  loading?: boolean;
  embedded?: boolean;
  compact?: boolean;
}

export const STATUS_STYLES: Record<
  RiderLiveStatus,
  { card: string; dot: string; text: string; badge: string }
> = {
  Available: {
    card: "border-[#A7F3D0] bg-linear-to-br from-[#ECFDF5] to-[#D1FAE5]",
    dot: "bg-emerald-500",
    text: "text-emerald-700",
    badge: "bg-emerald-100 text-emerald-700",
  },
  "On Delivery": {
    card: "border-[#FBCFE8] bg-linear-to-br from-[#FDF2F8] to-[#FCE7F3]",
    dot: "bg-pink-500",
    text: "text-pink-700",
    badge: "bg-pink-100 text-pink-700",
  },
  Returning: {
    card: "border-[#BAE6FD] bg-linear-to-br from-[#F0F9FF] to-[#E0F2FE]",
    dot: "bg-sky-500",
    text: "text-sky-700",
    badge: "bg-sky-100 text-sky-700",
  },
  Break: {
    card: "border-[#FDE68A] bg-linear-to-br from-[#FFFBEB] to-[#FEF3C7]",
    dot: "bg-amber-500",
    text: "text-amber-700",
    badge: "bg-amber-100 text-amber-700",
  },
  Offline: {
    card: "border-slate-200 bg-linear-to-br from-slate-50 to-slate-100",
    dot: "bg-slate-400",
    text: "text-slate-600",
    badge: "bg-slate-100 text-slate-600",
  },
  Overdue: {
    card: "border-[#FECDD3] bg-linear-to-br from-[#FFF1F2] to-[#FFE4E6]",
    dot: "bg-rose-500",
    text: "text-rose-700",
    badge: "bg-rose-100 text-rose-700",
  },
};

export function RiderStatusGrid({ summary, loading }: Props) {
  const counts = summary?.statusCounts ?? [];
  const total = counts.reduce((s, c) => s + c.count, 0);

  return (
    <div className={`${RIDER_CARD} flex h-full flex-col`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className={RIDER_H3}>Rider Status</h3>
          <p className={RIDER_SUB}>Live fleet snapshot</p>
        </div>
        <span className="rounded-full bg-[#FCE7F3] px-2.5 py-1 text-[11px] font-bold text-[#BE185D]">
          {loading ? "…" : `${total} riders`}
        </span>
      </div>
      <div className="grid flex-1 grid-cols-2 gap-2">
        {counts.map(({ status, count }) => {
          const s = STATUS_STYLES[status];
          return (
            <div key={status} className={`rounded-xl border p-2.5 ${s.card}`}>
              <div className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                <p
                  className={`truncate text-[9px] font-bold tracking-wide uppercase ${s.text}`}
                >
                  {status}
                </p>
              </div>
              <p className="mt-1.5 text-xl font-extrabold text-slate-900">
                {loading ? "…" : count}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RiderTimingSla({
  summary,
  loading,
  embedded,
  compact,
}: Props) {
  const metrics = summary?.timingSla ?? [];
  const shown = compact ? metrics.slice(0, 4) : metrics;

  const body = (
    <div
      className={`grid gap-2 ${
        compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-5"
      }`}
    >
      {shown.map((m) => {
        const hasDelta = m.deltaPct !== null && m.deltaPct !== undefined;
        const delta = Number(m.deltaPct || 0);
        const good = m.goodWhenDown ? delta <= 0 : delta >= 0;
        return (
          <div
            key={m.key}
            className="rounded-xl border border-[#FCE7F3] bg-[#FFF7FB] p-2.5"
          >
            <p className="truncate text-[10px] font-semibold text-slate-500">
              {m.label}
            </p>
            <p className="mt-1 text-lg font-extrabold text-slate-900">
              {loading ? "…" : m.value}
              <span className="ml-1 text-[10px] font-semibold text-slate-400">
                {m.unit}
              </span>
            </p>
            {hasDelta ? (
              <p
                className={`mt-0.5 text-[10px] font-bold ${
                  good ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {delta > 0 ? "+" : ""}
                {delta.toFixed(1)}%
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );

  if (embedded) return body;

  return (
    <div className={RIDER_CARD}>
      <h3 className={`${RIDER_H3} mb-3`}>Timing &amp; SLA Management</h3>
      {body}
    </div>
  );
}
