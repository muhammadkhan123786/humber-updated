"use client";

import React, { useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Download,
  MapPin,
  Plus,
  Search,
  Star,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import Pagination from "@/components/ui/Pagination";
import { RiderOpsRow } from "../types/riderMgmt";
import { STATUS_STYLES } from "./RiderStatusPanels";
import { RIDER_CARD, RIDER_H3, RIDER_SUB } from "./riderUi";

export const STATUS_FILTERS = [
  "All",
  "Available",
  "On Delivery",
  "Returning",
  "Break",
  "Offline",
  "Overdue",
] as const;

interface RiderOpsTableProps {
  rows: RiderOpsRow[];
  loading: boolean;
  total: number;
  page: number;
  totalPages: number;
  search: string;
  status: string;
  onSearchChange: (v: string) => void;
  onStatusChange: (v: string) => void;
  onPageChange: (p: number) => void;
}

function riskBadge(label: string) {
  const l = (label || "Low").toLowerCase();
  if (l === "low") return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100";
  if (l.includes("delay")) return "bg-amber-50 text-amber-700 ring-1 ring-amber-100";
  if (l.includes("route") || l.includes("deviat"))
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-100";
  return "bg-rose-50 text-rose-700 ring-1 ring-rose-100";
}

export function RiderOpsTable({
  rows,
  loading,
  total,
  page,
  totalPages,
  search,
  status,
  onSearchChange,
  onStatusChange,
  onPageChange,
}: RiderOpsTableProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const showingFrom = total === 0 ? 0 : (page - 1) * 10 + 1;
  const showingTo = Math.min(page * 10, total);

  return (
    <div className={`${RIDER_CARD} md:p-5`}>
      <div className="mb-4">
        <h3 className={RIDER_H3}>Riders</h3>
        <p className={RIDER_SUB}>
          {loading
            ? "Loading…"
            : `Showing ${showingFrom}-${showingTo} of ${total} riders`}
        </p>
      </div>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search riders by name, ID, phone..."
              className="h-10 w-full rounded-xl border border-[#E9E4F7] bg-[#FCFBFF] py-2 pr-3 pl-9 text-sm text-slate-700 outline-none focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/20"
            />
          </div>
          <button
            type="button"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E9E4F7] bg-white px-3 text-sm font-medium text-slate-600"
          >
            <CalendarDays size={16} /> Today
          </button>
          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-10 rounded-xl border border-[#E9E4F7] bg-white px-3 text-sm text-slate-600 outline-none focus:border-[#7C3AED]"
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s} value={s}>
                {s === "All" ? "All Statuses" : s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toast.message("Export uses current filtered list")}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E9E4F7] bg-white px-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download size={16} /> Export
          </button>
          <button
            type="button"
            onClick={() => toast.message("Assign delivery coming next")}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E9E4F7] bg-white px-3.5 text-sm font-semibold text-slate-700 hover:bg-[#F5F3FF]"
          >
            <Truck size={16} /> Assign Delivery
          </button>
          <button
            type="button"
            onClick={() => toast.message("Create schedule coming next")}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-[#F54900] to-[#E60076] px-3.5 text-sm font-bold text-white shadow-md shadow-rose-200/50 hover:opacity-95"
          >
            <Plus size={16} /> Create Schedule
          </button>
        </div>
      </div>

      <div
        className={`overflow-hidden rounded-xl border border-[#E9E4F7] ${loading ? "opacity-50" : ""}`}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1280px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E9E4F7] bg-[#FFF5F7] text-[10px] font-extrabold tracking-wide text-[#BE185D]/70 uppercase">
                <th className="px-3 py-3 whitespace-nowrap">Rider ID</th>
                <th className="px-3 py-3 whitespace-nowrap">Rider Name</th>
                <th className="px-3 py-3 whitespace-nowrap">Contact</th>
                <th className="px-3 py-3 whitespace-nowrap">Current Zone</th>
                <th className="px-3 py-3 whitespace-nowrap">Live Status</th>
                <th className="px-3 py-3 whitespace-nowrap">Orders Today</th>
                <th className="px-3 py-3 whitespace-nowrap">In Transit</th>
                <th className="px-3 py-3 whitespace-nowrap">On-Time %</th>
                <th className="px-3 py-3 whitespace-nowrap">Avg ETA</th>
                <th className="px-3 py-3 whitespace-nowrap">Current Location</th>
                <th className="px-3 py-3 whitespace-nowrap">Next Stop</th>
                <th className="px-3 py-3 whitespace-nowrap">AI Risk</th>
                <th className="px-3 py-3 whitespace-nowrap">Rating</th>
                <th className="px-3 py-3 whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FCE7F3] bg-white">
              {rows.length === 0 && !loading ? (
                <tr>
                  <td
                    colSpan={14}
                    className="px-3 py-12 text-center text-slate-400"
                  >
                    No riders match your filters
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const open = openId === r.id;
                  const st = STATUS_STYLES[r.liveStatus];
                  return (
                    <React.Fragment key={r.id}>
                      <tr className="hover:bg-[#FFF7FB]/80">
                        <td className="px-3 py-3">
                          <span className="rounded-lg bg-orange-50 px-2 py-1 text-[10px] font-bold text-orange-600">
                            {r.riderAutoId}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#F54900] to-[#E60076] text-[10px] font-bold text-white">
                              {(r.name?.[0] || "R").toUpperCase()}
                            </div>
                            <span className="font-bold text-slate-800">
                              {r.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-xs whitespace-nowrap text-slate-600">
                          {r.phone}
                        </td>
                        <td className="px-3 py-3 text-xs font-medium whitespace-nowrap text-slate-700">
                          {r.zone} Zone
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${st.badge}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${st.dot}`}
                            />
                            {r.liveStatus}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center font-bold text-slate-800">
                          {r.ordersToday}
                        </td>
                        <td className="px-3 py-3 text-center font-bold text-slate-800">
                          {r.inTransit}
                        </td>
                        <td className="px-3 py-3 font-semibold whitespace-nowrap text-slate-800">
                          {r.onTimePct.toFixed(1)}%
                        </td>
                        <td className="px-3 py-3 text-xs whitespace-nowrap text-slate-600">
                          {r.avgEtaMinutes} min
                        </td>
                        <td className="px-3 py-3 text-xs text-slate-600">
                          <span className="inline-flex max-w-[140px] items-center gap-1 truncate">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-pink-500" />
                            {r.currentLocation}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-xs font-semibold whitespace-nowrap text-slate-700">
                          {r.nextStopTime || "—"}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-flex rounded-lg px-2 py-1 text-[11px] font-bold ${riskBadge(r.aiRiskLabel)}`}
                          >
                            {r.aiRiskLabel}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {r.rating.toFixed(1)}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => setOpenId(open ? null : r.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#FBCFE8] bg-white px-2.5 py-1.5 text-xs font-bold text-[#BE185D] hover:bg-[#FDF2F8]"
                          >
                            Details
                            {open ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>
                      {open ? (
                        <tr className="bg-[#FFF7FB]">
                          <td colSpan={14} className="px-4 py-3">
                            <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 md:grid-cols-4">
                              <p>
                                <span className="block font-bold text-slate-800">
                                  Rider
                                </span>
                                {r.name} ({r.riderAutoId})
                              </p>
                              <p>
                                <span className="block font-bold text-slate-800">
                                  Contact
                                </span>
                                {r.phone}
                              </p>
                              <p>
                                <span className="block font-bold text-slate-800">
                                  Zone / Location
                                </span>
                                {r.zone} Zone · {r.currentLocation}
                              </p>
                              <p>
                                <span className="block font-bold text-slate-800">
                                  Performance
                                </span>
                                {r.onTimePct.toFixed(1)}% on-time ·{" "}
                                {r.avgEtaMinutes} min avg ETA ·{" "}
                                {r.rating.toFixed(1)} rating
                              </p>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 ? (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
          variant="purple"
        />
      ) : null}
    </div>
  );
}
