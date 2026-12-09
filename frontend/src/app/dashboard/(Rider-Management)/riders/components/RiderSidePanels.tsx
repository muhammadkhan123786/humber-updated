import { AlertOctagon, Sparkles, ShieldAlert } from "lucide-react";
import { RiderMgmtSummary } from "../types/riderMgmt";
import { RIDER_CARD, RIDER_H3 } from "./riderUi";

interface Props {
  summary?: RiderMgmtSummary | null;
  loading?: boolean;
  horizontal?: boolean;
}

export function RiderSidePanels({ summary, loading, horizontal }: Props) {
  const urgent = summary?.urgentAttention ?? [];
  const actions = summary?.recommendations ?? [];
  const risky = summary?.highRiskOrders ?? [];

  const severityStyle: Record<string, string> = {
    critical: "border-rose-200 bg-rose-50 text-rose-700",
    warning: "border-amber-200 bg-amber-50 text-amber-700",
    info: "border-sky-200 bg-sky-50 text-sky-700",
  };

  return (
    <div
      className={
        horizontal
          ? "grid grid-cols-1 gap-4 md:grid-cols-3"
          : "space-y-4"
      }
    >
      <div className={RIDER_CARD}>
        <div className="mb-3 flex items-center gap-2">
          <AlertOctagon className="h-4 w-4 text-rose-500" />
          <h3 className={RIDER_H3}>Urgent Attention</h3>
          {!loading && urgent.length ? (
            <span className="ml-auto rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
              {urgent.length}
            </span>
          ) : null}
        </div>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : urgent.length ? (
          <div className="space-y-2">
            {urgent.slice(0, horizontal ? 3 : undefined).map((u) => (
              <div
                key={u.id}
                className={`rounded-xl border p-2.5 ${severityStyle[u.severity]}`}
              >
                <p className="text-xs font-bold">{u.title}</p>
                <p className="mt-0.5 text-[11px] opacity-80">{u.detail}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">Nothing urgent right now.</p>
        )}
      </div>

      <div className={RIDER_CARD}>
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#DB2777]" />
          <h3 className={RIDER_H3}>AI Recommended Actions</h3>
        </div>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : actions.length ? (
          <ul className="space-y-2">
            {actions.slice(0, horizontal ? 3 : undefined).map((a, i) => (
              <li
                key={i}
                className="rounded-xl border border-[#FCE7F3] bg-[#FFF7FB] p-2.5 text-xs font-medium text-slate-700"
              >
                {a}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-400">No recommendations yet.</p>
        )}
      </div>

      <div className={RIDER_CARD}>
        <div className="mb-3 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-pink-500" />
          <h3 className={RIDER_H3}>High-Risk Orders</h3>
        </div>
        <p className="mb-3 text-[11px] font-medium text-slate-500">
          Delivery prediction
        </p>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : risky.length ? (
          <div className="space-y-2">
            {risky.slice(0, horizontal ? 3 : undefined).map((o) => (
              <div
                key={o.id}
                className="rounded-xl border border-[#FBCFE8] bg-[#FDF2F8] p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-800">
                    {o.orderNumber}
                  </p>
                  <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold text-pink-700">
                    {o.aiRiskLabel}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  {o.customerName}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {o.riderName} · ETA {o.etaMinutes} min
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No high-risk orders.</p>
        )}
      </div>
    </div>
  );
}
