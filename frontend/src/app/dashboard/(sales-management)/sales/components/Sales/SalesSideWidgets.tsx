"use client";

import { useState } from "react";
import { AlertTriangle, Sparkles } from "lucide-react";
import { SalesSummary } from "../../types/sales";

interface SalesSideWidgetsProps {
  alerts?: SalesSummary["inventoryAlerts"];
  recommendations?: string[];
}

function unitsBadge(unitsLeft: number, level?: string) {
  if (level === "Critical" || unitsLeft <= 4) {
    return "bg-rose-100 text-rose-700";
  }
  if (unitsLeft <= 6) {
    return "bg-amber-100 text-amber-700";
  }
  return "bg-yellow-100 text-yellow-800";
}

export function SalesSideWidgets({
  alerts = [],
  recommendations = [],
}: SalesSideWidgetsProps) {
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#E9E4F7] bg-white p-4 shadow-[0_8px_24px_rgba(91,33,182,0.06)]">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
            <AlertTriangle className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-extrabold text-[#6D28D9]">
            Inventory Alerts
          </h3>
        </div>
        <div className="space-y-2.5">
          {alerts.length ? (
            alerts.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-[#F3E8FF] bg-[#FCFBFF] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-800">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Reorder recommended · ~{item.leadDays} day lead
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${unitsBadge(item.unitsLeft, item.level)}`}
                >
                  {item.unitsLeft} left
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400">No inventory alerts</p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E9E4F7] bg-white p-4 shadow-[0_8px_24px_rgba(91,33,182,0.06)]">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#7C3AED]">
            <Sparkles className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-extrabold text-[#6D28D9]">
            AI Recommended Actions
          </h3>
        </div>
        <div className="space-y-1.5">
          {recommendations.length ? (
            recommendations.map((action, idx) => (
              <label
                key={action}
                className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-transparent px-2 py-2 hover:border-[#E9E4F7] hover:bg-[#F5F3FF]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(checked[idx])}
                  onChange={() =>
                    setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#7C3AED] focus:ring-[#7C3AED]"
                />
                <span
                  className={`text-xs font-medium ${
                    checked[idx]
                      ? "text-slate-400 line-through"
                      : "text-slate-700"
                  }`}
                >
                  {action}
                </span>
              </label>
            ))
          ) : (
            <p className="text-xs text-slate-400">No recommendations</p>
          )}
        </div>
      </div>
    </div>
  );
}
