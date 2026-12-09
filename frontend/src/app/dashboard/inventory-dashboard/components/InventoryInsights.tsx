import {
  AlertTriangle,
  ChevronRight,
  Clock3,
  MapPin,
  Package,
  Sparkles,
  TrendingUp,
  Truck,
  Warehouse,
} from "lucide-react";
import { InvMgmtSummary } from "../types/inventoryMgmt";

const CARD =
  "rounded-2xl border border-[#E9E4F7] bg-white p-4 shadow-[0_8px_24px_rgba(108,92,231,0.08)]";
const H3 = "text-[15px] font-extrabold tracking-tight text-[#6C5CE7] md:text-base";
const SUB = "mt-0.5 text-[11px] font-medium text-slate-500";

const TONE: Record<string, string> = {
  success: "bg-emerald-100 text-emerald-600",
  info: "bg-sky-100 text-sky-600",
  warning: "bg-amber-100 text-amber-600",
  danger: "bg-rose-100 text-rose-600",
};

const ACTIVITY_PILL: Record<string, string> = {
  "Stock In": "bg-emerald-50 text-emerald-700",
  Reserved: "bg-pink-50 text-pink-700",
  Picked: "bg-sky-50 text-sky-700",
  "Stock Out": "bg-rose-50 text-rose-700",
  Dispatched: "bg-indigo-50 text-indigo-700",
  "Transfer In": "bg-teal-50 text-teal-700",
  "QC Hold": "bg-amber-50 text-amber-700",
};

interface Props {
  summary?: InvMgmtSummary | null;
  loading?: boolean;
}

function formatScan(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function SelectedProductTracking({ summary, loading }: Props) {
  const p = summary?.selectedProduct;
  const whCode = p?.warehouseCode || "";

  return (
    <div className={CARD}>
      <h3 className={H3}>Selected Product Tracking</h3>
      <p className={SUB}>Live location &amp; last scan</p>

      {loading ? (
        <p className="mt-3 text-sm text-slate-400">Loading…</p>
      ) : p ? (
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:gap-3">
          <div className="flex min-w-0 flex-1 gap-3">
            <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-xl bg-[#F5F3FF] text-3xl ring-1 ring-[#EDE9FE]">
              {p.imageEmoji}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-extrabold text-slate-900">{p.name}</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {p.status}
                </span>
              </div>
              <p className="mt-1 break-words text-[10px] leading-relaxed text-slate-500">
                SKU: {p.sku} · Barcode: {p.barcode || "—"}
                <br />
                Serial: {p.serialNo || "—"} · Batch: {p.batchCode || "—"}
              </p>
            </div>
          </div>

          <div className="min-w-0 space-y-1.5 text-[11px] sm:min-w-[140px] sm:shrink-0">
            <Meta
              icon={Warehouse}
              text={`${p.warehouse}${whCode ? ` (${whCode})` : ""}`}
            />
            <Meta icon={MapPin} text={p.binLocation} />
            <Meta icon={Clock3} text={formatScan(p.lastScanAt)} />
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-400">No product selected</p>
      )}
    </div>
  );
}

function Meta({
  icon: Icon,
  text,
}: {
  icon: typeof Warehouse;
  text: string;
}) {
  return (
    <div className="flex items-center gap-1.5 text-slate-600">
      <Icon className="h-3.5 w-3.5 shrink-0 text-[#6C5CE7]" />
      <span className="truncate font-semibold">{text}</span>
    </div>
  );
}

export function InventoryMovement({ summary, loading }: Props) {
  const rows = (summary?.recentMovements ?? []).slice(0, 5);

  return (
    <div className={CARD}>
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <h3 className={H3}>Inventory Movement (Recent)</h3>
          <p className={SUB}>Latest stock activity</p>
        </div>
        <button
          type="button"
          className="shrink-0 text-[11px] font-bold text-[#6C5CE7] hover:underline"
        >
          View All
        </button>
      </div>

      <div className="overflow-x-auto">
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : rows.length ? (
          <table className="w-full min-w-[360px] text-left text-[11px]">
            <thead>
              <tr className="border-b border-[#EDE9FE] text-[9px] font-extrabold tracking-wide text-slate-400 uppercase">
                <th className="py-1.5 pr-2">Time</th>
                <th className="py-1.5 pr-2">Reference</th>
                <th className="py-1.5 pr-2">Activity</th>
                <th className="py-1.5 pr-2">Qty</th>
                <th className="py-1.5">User</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F0FB]">
              {rows.map((r) => (
                <tr key={r.id} className="text-slate-700">
                  <td className="py-1.5 pr-2 font-semibold whitespace-nowrap">
                    {r.timeLabel}
                  </td>
                  <td className="py-1.5 pr-2 font-mono text-[10px] text-slate-500">
                    {r.reference}
                  </td>
                  <td className="py-1.5 pr-2">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold ${ACTIVITY_PILL[r.activity] || "bg-slate-100 text-slate-600"}`}
                    >
                      {r.activity}
                    </span>
                  </td>
                  <td
                    className={`py-1.5 pr-2 font-extrabold ${
                      r.qty >= 0 ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {r.qty >= 0 ? `+${r.qty}` : r.qty}
                  </td>
                  <td className="py-1.5 font-semibold text-slate-600">
                    {r.userName}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-slate-400">No recent movements</p>
        )}
      </div>
    </div>
  );
}

const INSIGHT_ICONS = [
  Package,
  TrendingUp,
  AlertTriangle,
  TrendingUp,
  Truck,
  AlertTriangle,
];

export function InventoryInsights({ summary, loading }: Props) {
  const items = summary?.insights ?? [];

  return (
    <div className={CARD}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#6C5CE7]">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div>
            <h3 className={H3}>AI Insights &amp; Recommendations</h3>
            <p className={SUB}>Actionable stock intelligence</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-[#EDE9FE] px-2 py-0.5 text-[9px] font-bold text-[#6C5CE7]">
          AI Powered
        </span>
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : items.length ? (
        <div className="space-y-1.5">
          {items.map((item, idx) => {
            const Icon = INSIGHT_ICONS[idx % INSIGHT_ICONS.length];
            return (
              <button
                key={item.id}
                type="button"
                className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-[#F8F7FF]"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${TONE[item.tone]}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1 text-[12px] leading-snug">
                  <span className="font-extrabold text-slate-800">
                    {item.title}:{" "}
                  </span>
                  <span className="font-medium text-slate-500">
                    {item.detail}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-slate-400">No insights right now.</p>
      )}
    </div>
  );
}
