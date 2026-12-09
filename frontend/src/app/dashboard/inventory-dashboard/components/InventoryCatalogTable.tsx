"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  Download,
  Eye,
  MoreVertical,
  Pencil,
  Plus,
  ScanBarcode,
  Search,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import Pagination from "@/components/ui/Pagination";
import { InvMgmtProduct } from "../types/inventoryMgmt";

interface Props {
  rows: InvMgmtProduct[];
  loading: boolean;
  total: number;
  page: number;
  totalPages: number;
  search: string;
  status: string;
  warehouse: string;
  category: string;
  aiFilter: string;
  warehouses: string[];
  categories: string[];
  statuses: string[];
  onSearchChange: (v: string) => void;
  onStatusChange: (v: string) => void;
  onWarehouseChange: (v: string) => void;
  onCategoryChange: (v: string) => void;
  onAiFilterChange: (v: string) => void;
  onPageChange: (p: number) => void;
}

const STATUS_PILL: Record<string, string> = {
  "In Stock": "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
  "Low Stock": "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
  "Out of Stock": "bg-rose-50 text-rose-700 ring-1 ring-rose-100",
  Overstock: "bg-violet-50 text-violet-700 ring-1 ring-violet-100",
};

const CAT_PILL: Record<string, string> = {
  "Mobility Scooters": "bg-indigo-50 text-indigo-700",
  Batteries: "bg-amber-50 text-amber-700",
  Parts: "bg-sky-50 text-sky-700",
  Accessories: "bg-pink-50 text-pink-700",
  Chargers: "bg-teal-50 text-teal-700",
  Covers: "bg-slate-100 text-slate-700",
};

export function InventoryCatalogTable({
  rows,
  loading,
  total,
  page,
  totalPages,
  search,
  status,
  warehouse,
  category,
  aiFilter,
  warehouses,
  categories,
  statuses,
  onSearchChange,
  onStatusChange,
  onWarehouseChange,
  onCategoryChange,
  onAiFilterChange,
  onPageChange,
}: Props) {
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const showingFrom = total === 0 ? 0 : (page - 1) * 10 + 1;
  const showingTo = Math.min(page * 10, total);

  return (
    <div className="rounded-2xl border border-[#E9E4F7] bg-white p-4 shadow-[0_8px_24px_rgba(108,92,231,0.08)]">
      <div className="mb-3 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative min-w-0 w-full flex-1 sm:min-w-[200px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products by name, SKU, serial, barcode..."
              className="h-9 w-full rounded-xl border border-[#E9E4F7] bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/20"
            />
          </div>
          <select
            value={warehouse}
            onChange={(e) => onWarehouseChange(e.target.value)}
            className="h-9 w-full rounded-xl border border-[#E9E4F7] bg-white px-3 text-xs font-semibold text-slate-600 sm:w-auto"
          >
            <option value="all">All Warehouses</option>
            {warehouses.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="h-9 w-full rounded-xl border border-[#E9E4F7] bg-white px-3 text-xs font-semibold text-slate-600 sm:w-auto"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-9 w-full rounded-xl border border-[#E9E4F7] bg-white px-3 text-xs font-semibold text-slate-600 sm:w-auto"
          >
            <option value="all">All Statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={aiFilter}
            onChange={(e) => onAiFilterChange(e.target.value)}
            className="h-9 w-full rounded-xl border border-[#E9E4F7] bg-white px-3 text-xs font-semibold text-slate-600 sm:w-auto"
          >
            <option value="all">AI Filter</option>
            <option value="reorder">Reorder soon</option>
            <option value="excess">Excess stock</option>
            <option value="dead">Dead stock</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => toast.message("Barcode scan coming next")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E9E4F7] px-3 text-xs font-semibold text-[#6C5CE7] hover:bg-[#F8F7FF]"
          >
            <ScanBarcode size={14} /> Scan Barcode
          </button>
          <button
            type="button"
            onClick={() => toast.message("Stock transfer coming next")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E9E4F7] px-3 text-xs font-semibold text-[#6C5CE7] hover:bg-[#F8F7FF]"
          >
            <ArrowLeftRight size={14} /> Stock Transfer
          </button>
          <button
            type="button"
            onClick={() => toast.message("Export uses current filtered list")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E9E4F7] px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download size={14} /> Export
          </button>
          <button
            type="button"
            onClick={() => toast.message("Open product registration")}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#6C5CE7] px-3 text-xs font-bold text-white shadow-sm hover:bg-[#5B4CDB]"
          >
            <Plus size={14} strokeWidth={3} /> Add Product
          </button>
        </div>
      </div>

      <p className="mb-2 text-[11px] font-medium text-slate-500">
        {loading
          ? "Loading…"
          : `Showing ${showingFrom}-${showingTo} of ${total} products`}
      </p>

      <div
        className={`overflow-hidden rounded-xl border border-[#E9E4F7] ${loading ? "opacity-50" : ""}`}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1400px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E9E4F7] bg-[#F8F7FF] text-[10px] font-extrabold tracking-wide text-slate-500 uppercase">
                <th className="px-3 py-3">
                  <input
                    type="checkbox"
                    className="rounded border-slate-300"
                    readOnly
                  />
                </th>
                <th className="px-3 py-3">Product</th>
                <th className="px-3 py-3">SKU</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Warehouse / Bin</th>
                <th className="px-3 py-3">On Hand</th>
                <th className="px-3 py-3">Reserved</th>
                <th className="px-3 py-3">Available</th>
                <th className="px-3 py-3">Inbound</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Stock Value</th>
                <th className="px-3 py-3">Days Left</th>
                <th className="px-3 py-3">AI Recommendation</th>
                <th className="px-3 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F0FB]">
              {rows.length === 0 && !loading ? (
                <tr>
                  <td
                    colSpan={14}
                    className="px-3 py-12 text-center text-slate-400"
                  >
                    No products match your filters
                  </td>
                </tr>
              ) : (
                rows.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAFAFF]">
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        checked={Boolean(selected[p.id])}
                        onChange={() =>
                          setSelected((prev) => ({
                            ...prev,
                            [p.id]: !prev[p.id],
                          }))
                        }
                        className="rounded border-slate-300 text-[#6C5CE7]"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F3FF] text-lg">
                          {p.imageEmoji}
                        </div>
                        <p className="font-bold text-slate-900">{p.name}</p>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs font-semibold text-slate-600">
                      {p.sku}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${CAT_PILL[p.category] || "bg-slate-100 text-slate-700"}`}
                      >
                        {p.category}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs">
                      <p className="font-semibold text-slate-700">
                        {p.warehouse}
                      </p>
                      <p className="font-mono text-[10px] text-slate-400">
                        {p.binLocation || "—"}
                      </p>
                    </td>
                    <td className="px-3 py-3 font-bold text-slate-900">
                      {p.stockQty}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-600">
                      {p.reservedQty}
                    </td>
                    <td className="px-3 py-3 font-semibold text-emerald-700">
                      {p.availableQty}
                    </td>
                    <td className="px-3 py-3 font-semibold text-sky-700">
                      {p.inboundQty}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_PILL[p.stockStatus]}`}
                      >
                        {p.stockStatus}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-bold text-slate-800">
                      £{Number(p.stockValue || 0).toLocaleString("en-GB")}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-600">
                      {p.daysLeft}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex max-w-[200px] items-center gap-1 truncate rounded-lg bg-[#F5F3FF] px-2 py-1 text-[11px] font-semibold text-[#6C5CE7]">
                        <Sparkles className="h-3 w-3 shrink-0" />
                        {p.aiRecommendation}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="rounded-lg border border-[#E9E4F7] p-1.5 text-slate-500 hover:bg-[#F5F3FF] hover:text-[#6C5CE7]"
                          aria-label="View"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          className="rounded-lg border border-[#E9E4F7] p-1.5 text-slate-500 hover:bg-[#F5F3FF] hover:text-[#6C5CE7]"
                          aria-label="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          className="rounded-lg border border-[#E9E4F7] p-1.5 text-slate-500 hover:bg-[#F5F3FF] hover:text-[#6C5CE7]"
                          aria-label="More"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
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
