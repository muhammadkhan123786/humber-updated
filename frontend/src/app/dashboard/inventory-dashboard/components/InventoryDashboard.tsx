"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { InventoryBanner } from "./InventoryBanner";
import { InventoryKpis } from "./InventoryKpis";
import {
  AiDemandForecast,
  InventoryStatusDonut,
  WarehouseDistribution,
} from "./InventoryCharts";
import { InventoryJourney } from "./InventoryJourney";
import {
  InventoryInsights,
  InventoryMovement,
  SelectedProductTracking,
} from "./InventoryInsights";
import { InventoryCatalogTable } from "./InventoryCatalogTable";
import { inventoryMgmtService } from "../services/inventoryMgmtService";
import {
  InvMgmtProduct,
  InvMgmtSummary,
} from "../types/inventoryMgmt";

const PAGE_SIZE = 10;
const SUMMARY_POLL_MS = 15000;

export default function InventoryDashboard() {
  const [summary, setSummary] = useState<InvMgmtSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  const [rows, setRows] = useState<InvMgmtProduct[]>([]);
  const [rowsLoading, setRowsLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [warehouses, setWarehouses] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);

  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [warehouse, setWarehouse] = useState("all");
  const [category, setCategory] = useState("all");
  const [aiFilter, setAiFilter] = useState("all");

  const loadSummary = useCallback(async (silent = false) => {
    try {
      const data = await inventoryMgmtService.getSummary();
      setSummary(data);
    } catch (error) {
      console.error(error);
      if (!silent) toast.error("Failed to load inventory dashboard");
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary(false);
    const id = setInterval(() => loadSummary(true), SUMMARY_POLL_MS);
    return () => clearInterval(id);
  }, [loadSummary]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const resetPage = useCallback((fn: (v: string) => void) => {
    return (v: string) => {
      fn(v);
      setPage(1);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setRowsLoading(true);
    (async () => {
      try {
        const res = await inventoryMgmtService.getProducts({
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch,
          status,
          warehouse,
          category,
          aiFilter,
        });
        if (cancelled) return;
        setRows(res.data);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setWarehouses(res.filters.warehouses || []);
        setCategories(res.filters.categories || []);
        setStatuses(res.filters.statuses || []);
      } catch (error) {
        console.error(error);
        if (!cancelled) toast.error("Failed to load products");
      } finally {
        if (!cancelled) setRowsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, debouncedSearch, status, warehouse, category, aiFilter]);

  return (
    <div className="min-h-screen space-y-3 bg-[#F3F4FB] p-1 font-sans">
      <InventoryBanner />
      <InventoryKpis kpis={summary?.kpis} loading={summaryLoading} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <AiDemandForecast summary={summary} loading={summaryLoading} />
        </div>
        <div className="xl:col-span-3">
          <InventoryStatusDonut summary={summary} loading={summaryLoading} />
        </div>
        <div className="xl:col-span-4">
          <WarehouseDistribution summary={summary} loading={summaryLoading} />
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-8">
          <InventoryJourney summary={summary} loading={summaryLoading} />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <SelectedProductTracking
              summary={summary}
              loading={summaryLoading}
            />
            <InventoryMovement summary={summary} loading={summaryLoading} />
          </div>
        </div>
        <div className="xl:col-span-4">
          <InventoryInsights summary={summary} loading={summaryLoading} />
        </div>
      </div>

      <InventoryCatalogTable
        rows={rows}
        loading={rowsLoading}
        total={total}
        page={page}
        totalPages={totalPages}
        search={searchQuery}
        status={status}
        warehouse={warehouse}
        category={category}
        aiFilter={aiFilter}
        warehouses={warehouses}
        categories={categories}
        statuses={statuses}
        onSearchChange={setSearchQuery}
        onStatusChange={resetPage(setStatus)}
        onWarehouseChange={resetPage(setWarehouse)}
        onCategoryChange={resetPage(setCategory)}
        onAiFilterChange={resetPage(setAiFilter)}
        onPageChange={setPage}
      />
    </div>
  );
}
