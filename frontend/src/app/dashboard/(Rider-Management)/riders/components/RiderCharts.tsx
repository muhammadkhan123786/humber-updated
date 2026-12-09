"use client";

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
import { RiderMgmtSummary } from "../types/riderMgmt";
import { RIDER_CARD, RIDER_H3, RIDER_SUB } from "./riderUi";

interface RiderChartsProps {
  summary?: RiderMgmtSummary | null;
  loading?: boolean;
}

const OUTCOME_COLORS: Record<string, string> = {
  onTime: "#7C3AED",
  delayRisk: "#F59E0B",
  failedRisk: "#EC4899",
};

export function RiderDeliveryForecastChart({ summary, loading }: RiderChartsProps) {
  const series = summary?.chartSeries ?? [];
  const insights = summary?.insights;
  const todayPoint = series.find((p) => p.isToday);
  const growth = Number(insights?.expectedDeliveries7GrowthPct || 0);

  return (
    <div className={`${RIDER_CARD} h-full`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className={RIDER_H3}>AI Delivery Prediction</h3>
          <p className={RIDER_SUB}>Historical vs forecasted deliveries</p>
        </div>
        <span className="rounded-full bg-[#FCE7F3] px-2.5 py-1 text-[11px] font-bold text-[#DB2777]">
          Live forecast
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-56 w-full lg:col-span-8">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Loading chart…
            </div>
          ) : series.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={series}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EDE9FE" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip />
                {todayPoint ? (
                  <ReferenceLine
                    x={todayPoint.day}
                    stroke="#7C3AED"
                    strokeDasharray="4 4"
                    label={{
                      value: "Today",
                      position: "insideTopRight",
                      fill: "#7C3AED",
                      fontSize: 11,
                    }}
                  />
                ) : null}
                <Line
                  type="monotone"
                  dataKey="historical"
                  name="Historical Deliveries"
                  stroke="#7C3AED"
                  strokeWidth={2.5}
                  dot={{ r: 2.5 }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="forecast"
                  name="AI Forecast"
                  stroke="#EC4899"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={{ r: 2.5 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              No delivery history yet
            </div>
          )}
        </div>

        <div className="space-y-3 lg:col-span-4">
          <div className="rounded-xl border border-[#FBCFE8] bg-linear-to-br from-[#FFF7FB] to-[#FCE7F3] p-3.5">
            <p className="text-[11px] font-bold text-[#BE185D]">
              Expected Deliveries (Next 7 Days)
            </p>
            <p className="mt-1 text-xl font-extrabold text-slate-900">
              {Number(insights?.expectedDeliveries7 || 0).toLocaleString("en-GB")}
            </p>
            <p
              className={`mt-1 text-[11px] font-bold ${
                growth >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {growth >= 0 ? "+" : ""}
              {growth.toFixed(1)}% vs last 7 days
            </p>
          </div>
          <div className="space-y-2 rounded-xl border border-[#FCE7F3] bg-[#FFF7FB] p-3 text-xs text-slate-600">
            <p className="text-[11px] font-extrabold tracking-wide text-[#BE185D] uppercase">
              Insights
            </p>
            <p>
              • Peak day:{" "}
              <strong className="text-slate-800">
                {insights?.peakDay
                  ? `${insights.peakDay} (${insights.peakDayVolume})`
                  : "—"}
              </strong>
            </p>
            <p>
              • Busiest zone today:{" "}
              <strong className="text-slate-800">
                {insights?.busiestZone || "—"}
              </strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RiderOutcomeDonut({ summary, loading }: RiderChartsProps) {
  const outcome = summary?.outcomePrediction;
  const segments = outcome?.segments ?? [];
  const hasData = (outcome?.total ?? 0) > 0;
  const lead = segments[0];

  return (
    <div className={`${RIDER_CARD} h-full`}>
      <h3 className={RIDER_H3}>Delivery Outcome Prediction</h3>
      <p className={RIDER_SUB}>
        {outcome?.basis === "forecast-next-7-days"
          ? "Next 7 days (AI risk scoring)"
          : "Based on last 7 days"}
      </p>

      <div className="mt-3 flex flex-col items-center gap-4">
        <div className="relative h-44 w-44">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Loading…
            </div>
          ) : hasData ? (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={segments}
                    dataKey="count"
                    nameKey="label"
                    innerRadius={52}
                    outerRadius={76}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {segments.map((s) => (
                      <Cell key={s.key} fill={OUTCOME_COLORS[s.key]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold text-slate-900">
                  {lead ? `${lead.pct.toFixed(1)}%` : "—"}
                </span>
                <span className="text-[10px] font-semibold text-slate-500">
                  On-Time
                </span>
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              No data
            </div>
          )}
        </div>

        <div className="w-full space-y-2">
          {segments.map((s) => (
            <div
              key={s.key}
              className="flex items-center justify-between rounded-lg bg-[#FCFBFF] px-3 py-2 text-xs"
            >
              <span className="flex items-center gap-2 font-semibold text-slate-600">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: OUTCOME_COLORS[s.key] }}
                />
                {s.label}
              </span>
              <span className="font-extrabold text-slate-900">
                {s.pct.toFixed(1)}%
                <span className="ml-1 font-medium text-slate-400">({s.count})</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
