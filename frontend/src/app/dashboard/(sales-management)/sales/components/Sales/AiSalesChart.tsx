"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import { SalesSummary } from "../../types/sales";

interface AiSalesChartProps {
  series?: SalesSummary["chartSeries"];
  insights?: SalesSummary["insights"] | null;
  loading?: boolean;
}

export function AiSalesChart({ series = [], insights, loading }: AiSalesChartProps) {
  const todayPoint = series.find((p) => p.isToday);
  const chartData = series.map((p) => ({
    day: p.day,
    historical: p.historical,
    forecast: p.forecast,
  }));
  const growth = Number(insights?.expectedRevenue14GrowthPct || 0);

  return (
    <div className="rounded-2xl border border-[#E9E4F7] bg-white p-5 shadow-[0_8px_24px_rgba(91,33,182,0.06)]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold tracking-tight text-[#6D28D9]">
            AI Sales Prediction
          </h3>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            Historical sales vs AI forecast
          </p>
        </div>
        <span className="rounded-full bg-[#EDE9FE] px-2.5 py-1 text-[11px] font-bold text-[#6D28D9]">
          Live forecast
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-56 w-full lg:col-span-8">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Loading chart…
            </div>
          ) : chartData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="actualFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7C3AED" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#7C3AED" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="forecastFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A78BFA" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#A78BFA" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#EDE9FE"
                  vertical={false}
                />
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
                />
                <Tooltip
                  formatter={(value: any) =>
                    `£${Number(value || 0).toLocaleString("en-GB")}`
                  }
                />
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
                <Area
                  type="monotone"
                  dataKey="historical"
                  stroke="#7C3AED"
                  fill="url(#actualFill)"
                  strokeWidth={2.5}
                  name="Historical Sales"
                  connectNulls={false}
                />
                <Area
                  type="monotone"
                  dataKey="forecast"
                  stroke="#A78BFA"
                  fill="url(#forecastFill)"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  name="AI Forecast"
                  connectNulls={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              No sales history yet
            </div>
          )}
        </div>

        <div className="space-y-3 lg:col-span-4">
          <div className="rounded-xl border border-[#DDD6FE] bg-linear-to-br from-[#F5F3FF] to-[#EDE9FE] p-3.5">
            <p className="text-[11px] font-bold text-[#6D28D9]">
              Expected Revenue (Next 14 Days)
            </p>
            <p className="mt-1 text-xl font-extrabold text-slate-900">
              £
              {Number(insights?.expectedRevenue14 || 0).toLocaleString("en-GB", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
            </p>
            <p
              className={`mt-1 text-[11px] font-bold ${
                growth >= 0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {growth >= 0 ? "+" : ""}
              {growth.toFixed(1)}%
            </p>
          </div>
          <div className="space-y-2 rounded-xl border border-[#E9E4F7] bg-[#FCFBFF] p-3 text-xs text-slate-600">
            <p className="text-[11px] font-extrabold tracking-wide text-[#7C3AED] uppercase">
              Insights
            </p>
            <p>
              • Demand spike likely:{" "}
              <strong className="text-slate-800">
                {insights?.demandSpike ? "Yes" : "No"}
              </strong>
            </p>
            <p>
              • Top-selling product:{" "}
              <strong className="text-slate-800">
                {insights?.topProduct || "—"}
              </strong>
            </p>
            <p>
              • Risk of stockout:{" "}
              <strong className="text-rose-600">
                {insights?.stockoutRisk || "—"}
              </strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
