"use client";

import { Search, Download, Plus } from "lucide-react";
import { SALES_SOURCES } from "../../constants/salesConstants";

interface FiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedSource: string;
  onSourceChange: (value: string) => void;
  selectedStatus: string;
  onStatusChange: (value: string) => void;
  dateRange: string;
  onDateRangeChange: (value: string) => void;
  onCreateOrder?: () => void;
  onExport?: () => void;
}

export const Filters = ({
  searchTerm,
  onSearchChange,
  selectedSource,
  onSourceChange,
  selectedStatus,
  onStatusChange,
  dateRange,
  onDateRangeChange,
  onCreateOrder,
  onExport,
}: FiltersProps) => {
  return (
    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by order #, customer..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E9E4F7] bg-white py-2 pr-3 pl-9 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/20"
          />
        </div>

        <select
          value={dateRange}
          onChange={(e) => onDateRangeChange(e.target.value)}
          className="h-10 rounded-xl border border-[#E9E4F7] bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/20"
        >
          <option value="7">Last 7 Days</option>
          <option value="14">Last 14 Days</option>
          <option value="30">Last 30 Days</option>
        </select>

        <select
          value={selectedSource}
          onChange={(e) => onSourceChange(e.target.value)}
          className="h-10 rounded-xl border border-[#E9E4F7] bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/20"
        >
          {SALES_SOURCES.map((source) => (
            <option key={source.value} value={source.value}>
              {source.label}
            </option>
          ))}
        </select>

        <select
          value={selectedStatus}
          onChange={(e) => onStatusChange(e.target.value)}
          className="h-10 rounded-xl border border-[#E9E4F7] bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/20"
        >
          <option value="all">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Processing">Processing</option>
          <option value="Packed">Packed</option>
          <option value="Shipped">Shipped</option>
          <option value="Delivered">Delivered</option>
          <option value="Returned">Returned</option>
        </select>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onExport}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E9E4F7] bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" />
          Export
        </button>
        <button
          type="button"
          onClick={onCreateOrder}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-[#7C3AED] to-[#5B21B6] px-3.5 text-sm font-semibold text-white shadow-md shadow-[#7C3AED]/25 hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          Create Order
        </button>
      </div>
    </div>
  );
};
