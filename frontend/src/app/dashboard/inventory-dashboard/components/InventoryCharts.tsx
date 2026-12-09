"use client";

import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { InvMgmtSummary } from "../types/inventoryMgmt";

const CARD =
  "rounded-2xl border border-[#E9E4F7] bg-white p-5 shadow-[0_8px_24px_rgba(108,92,231,0.08)]";
const H3 = "text-base font-extrabold tracking-tight text-[#6C5CE7] md:text-lg";
const SUB = "mt-0.5 text-xs font-medium text-slate-500";

const FALLBACK_COLORS: Record<string, string> = {
  Available: "#27AE60",
  Reserved: "#6C5CE7",
  "In Transit": "#2980B9",
  Damaged: "#E74C3C",
  Quarantine: "#F39C12",
  "Out of Stock": "#95A5A6",
};

const WH_BAR = ["#6C5CE7", "#27AE60", "#2980B9", "#F39C12"];

interface Props {
  summary?: InvMgmtSummary | null;
  loading?: boolean;
}

export function AiDemandForecast({ summary, loading }: Props) {
  const [range, setRange] = useState<7 | 14 | 30>(14);
  const series = summary?.chartSeries ?? [];
  const insights = summary?.forecastInsights;
  const todayPoint = series.find((p) => p.isToday);

  const filtered = useMemo(() => {
    const todayIdx = series.findIndex((p) => p.isToday);
    if (todayIdx < 0) return series;
    const from = Math.max(
      0,
      todayIdx - (range === 30 ? 14 : range === 14 ? 7 : 4),
    );
    const to = Math.min(
      series.length - 1,
      todayIdx + (range === 30 ? 14 : range),
    );
    return series.slice(from, to + 1);
  }, [series, range]);

  const predicted =
    range === 7
      ? insights?.predictedDemand7
      : range === 14
        ? insights?.predictedDemand14
        : insights?.predictedDemand30;

  return (
    <div className={CARD}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className={H3}>AI Demand Forecast</h3>
          <p className={SUB}>Historical demand vs AI predicted demand</p>
        </div>
        <div className="flex rounded-full border border-[#E9E4F7] bg-[#F8F7FF] p-1">
          {([7, 14, 30] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setRange(d)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                range === d
                  ? "bg-[#6C5CE7] text-white shadow-sm"
                  : "text-slate-500 hover:text-[#6C5CE7]"
              }`}
            >
              {d} Days
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="h-52 xl:col-span-7">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Loading chart…
            </div>
          ) : filtered.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={filtered}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#EDE9FE"
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  tick={{ fill: "#64748B", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: "#64748B", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip />
                {todayPoint ? (
                  <ReferenceLine
                    x={todayPoint.day}
                    stroke="#6C5CE7"
                    strokeDasharray="4 4"
                    label={{
                      value: "Today",
                      fill: "#6C5CE7",
                      fontSize: 10,
                      position: "insideTopRight",
                    }}
                  />
                ) : null}
                <Line
                  type="monotone"
                  dataKey="historical"
                  name="Historical Demand"
                  stroke="#6C5CE7"
                  strokeWidth={2.5}
                  dot={{ r: 2 }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="forecast"
                  name="AI Predicted Demand"
                  stroke="#A78BFA"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={{ r: 2 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              No demand history
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 xl:col-span-5 xl:grid-cols-1">
          <MetricBox
            label={`Predicted Demand (${range} Days)`}
            value={
              loading
                ? "…"
                : `${Number(predicted || 0).toLocaleString("en-GB")} units`
            }
            accent
          />
          <MetricBox
            label="Predicted Stockouts"
            value={
              loading
                ? "…"
                : `${Number(insights?.predictedStockouts || 0)} SKUs`
            }
          />
          <MetricBox
            label="Suggested Reorder Qty"
            value={
              loading
                ? "…"
                : `${Number(insights?.suggestedReorderQty || 0).toLocaleString("en-GB")} units`
            }
          />
          <MetricBox
            label="Peak Demand"
            value={
              loading
                ? "…"
                : `${insights?.peakDemandLabel || "—"} (${
                    (insights?.peakDemandPct || 0) >= 0 ? "+" : ""
                  }${Number(insights?.peakDemandPct || 0).toFixed(0)}%)`
            }
          />
        </div>
      </div>
    </div>
  );
}

function MetricBox({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-3 ${
        accent
          ? "border-[#DDD6FE] bg-linear-to-br from-[#F5F3FF] to-[#EEF2FF]"
          : "border-[#E9E4F7] bg-[#FAFAFF]"
      }`}
    >
      <p
        className={`text-[11px] font-bold ${accent ? "text-[#6C5CE7]" : "text-slate-500"}`}
      >
        {label}
      </p>
      <p className="mt-1 text-sm font-extrabold text-slate-900 md:text-base">
        {value}
      </p>
    </div>
  );
}

export function InventoryStatusDonut({ summary, loading }: Props) {
  const status = summary?.inventoryStatus;
  const segments = status?.segments ?? [];
  const total = status?.totalSkus ?? 0;

  return (
    <div className={`${CARD} flex flex-col`}>
      <h3 className={H3}>Inventory Status</h3>
      <p className={SUB}>SKU / unit health snapshot</p>

      <div className="mt-3 flex flex-1 flex-col items-center gap-3">
        <div className="relative h-40 w-40 shrink-0">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              …
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={segments}
                    dataKey="count"
                    nameKey="label"
                    innerRadius={48}
                    outerRadius={70}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {segments.map((s) => (
                      <Cell
                        key={s.key}
                        fill={
                          s.color || FALLBACK_COLORS[s.key] || "#6C5CE7"
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-extrabold text-slate-900">
                  {total.toLocaleString("en-GB")}
                </span>
                <span className="text-[10px] font-semibold text-slate-500">
                  SKUs
                </span>
              </div>
            </>
          )}
        </div>

        <div className="w-full space-y-1.5">
          {segments.map((s) => (
            <div
              key={s.key}
              className="flex items-center justify-between rounded-lg bg-[#FAFAFF] px-2.5 py-1.5 text-xs"
            >
              <span className="flex items-center gap-2 font-semibold text-slate-600">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor:
                      s.color || FALLBACK_COLORS[s.key] || "#6C5CE7",
                  }}
                />
                {s.label}
              </span>
              <span className="font-extrabold text-slate-900">
                {s.pct.toFixed(1)}%
                <span className="ml-1 font-medium text-slate-400">
                  ({Number(s.count).toLocaleString("en-GB")})
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WarehouseDistribution({ summary, loading }: Props) {
  const warehouses = summary?.warehouses ?? [];
  const maxStock = Math.max(
    1,
    ...warehouses.map((w) => w.stockOnHand || w.capacityPct || 0),
  );

  return (
    <div className={`${CARD} flex flex-col`}>
      <h3 className={H3}>Warehouse Stock Distribution</h3>
      <p className={SUB}>On-hand stock by location</p>

      <div className="mt-4 flex-1 space-y-4">
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : warehouses.length ? (
          warehouses.map((w, idx) => {
            const width = Math.max(
              8,
              Math.round(((w.stockOnHand || w.capacityPct) / maxStock) * 100),
            );
            return (
              <div key={w.name}>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-700">
                    {w.name}{" "}
                    <span className="font-semibold text-slate-400">
                      ({w.code})
                    </span>
                  </span>
                  <span className="font-semibold text-slate-500">
                    {Number(w.stockOnHand || 0).toLocaleString("en-GB")} ·{" "}
                    {w.capacityPct}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#EDE9FE]">
                  <div
                    className="h-2.5 rounded-full transition-all"
                    style={{
                      width: `${width}%`,
                      backgroundColor: WH_BAR[idx % WH_BAR.length],
                    }}
                  />
                </div>
              </div>
            );
          })
        ) : (
          <p className="text-sm text-slate-400">No warehouses</p>
        )}
      </div>
    </div>
  );
}
