"use client";

import { MapPin } from "lucide-react";
import { RiderMgmtSummary } from "../types/riderMgmt";
import { RIDER_CARD, RIDER_H3, RIDER_SUB } from "./riderUi";

interface RiderGpsMapProps {
  summary?: RiderMgmtSummary | null;
  loading?: boolean;
}

const PIN_COLOR: Record<string, string> = {
  "On Delivery": "bg-violet-500 ring-violet-200",
  Returning: "bg-sky-500 ring-sky-200",
  "Delay Risk": "bg-amber-500 ring-amber-200",
  "Route Deviation": "bg-rose-500 ring-rose-200",
};

const LEGEND = [
  { label: "On Delivery", color: "bg-violet-500" },
  { label: "Returning", color: "bg-sky-500" },
  { label: "Delay Risk", color: "bg-amber-500" },
  { label: "Route Deviation", color: "bg-rose-500" },
];

export function RiderGpsMap({ summary, loading }: RiderGpsMapProps) {
  const pins = summary?.trackingPins ?? [];
  const onDelivery =
    summary?.statusCounts?.find((s) => s.status === "On Delivery")?.count ?? 0;

  return (
    <div className={`flex h-full flex-col ${RIDER_CARD}`}>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h3 className={RIDER_H3}>Real-Time GPRS Tracking</h3>
          <p className={RIDER_SUB}>
            Rider status from live ops · map positions static
          </p>
        </div>
        <span className="rounded-full bg-[#FCE7F3] px-2.5 py-1 text-[11px] font-bold text-[#DB2777]">
          {loading ? "…" : `${onDelivery} on delivery`}
        </span>
      </div>

      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-xl border border-[#E9E4F7] bg-linear-to-br from-[#F8F5FF] via-[#EEF2FF] to-[#FDF2F8]">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "linear-gradient(#C7D2FE 1px, transparent 1px), linear-gradient(90deg, #C7D2FE 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="absolute top-[20%] left-[10%] h-[2px] w-[70%] rotate-6 bg-[#A5B4FC]/50" />
        <div className="absolute top-[55%] left-[5%] h-[2px] w-[80%] -rotate-3 bg-[#F9A8D4]/40" />
        <div className="absolute top-[10%] left-[40%] h-[75%] w-[2px] rotate-12 bg-[#C4B5FD]/40" />

        <div className="absolute top-3 left-3 rounded-lg bg-white/90 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 shadow-sm backdrop-blur">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3 text-[#DB2777]" />
            Hull / Humber Area
          </span>
        </div>

        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">
            Loading riders…
          </div>
        ) : pins.length ? (
          pins.map((pin) => (
            <div
              key={pin.riderAutoId}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
              style={{ top: `${pin.topPct}%`, left: `${pin.leftPct}%` }}
              title={`${pin.riderAutoId} · ${pin.name} · ${pin.pinStatus} · ${pin.locationLabel}`}
            >
              <div
                className={`flex h-8 min-w-8 items-center justify-center rounded-full px-1.5 text-[9px] font-black text-white shadow-md ring-4 ${
                  PIN_COLOR[pin.pinStatus] || PIN_COLOR["On Delivery"]
                }`}
              >
                {pin.riderAutoId.replace(/^RDR-?/i, "").slice(-3)}
              </div>
            </div>
          ))
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">
            No active riders to track
          </div>
        )}

        <div className="absolute right-3 bottom-3 space-y-1 rounded-xl border border-[#E9E4F7] bg-white/95 p-2.5 shadow-sm backdrop-blur">
          {LEGEND.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-2 text-[10px] font-semibold text-slate-600"
            >
              <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
              {item.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
