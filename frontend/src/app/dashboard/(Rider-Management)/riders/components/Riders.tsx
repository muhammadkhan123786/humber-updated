"use client";

import React, { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import RiderBanner from "./RiderBanner";
import { RiderKpis } from "./RiderKpis";
import { RiderDeliveryForecastChart, RiderOutcomeDonut } from "./RiderCharts";
import { RiderGpsMap } from "./RiderGpsMap";
import { RiderStatusGrid, RiderTimingSla } from "./RiderStatusPanels";
import { RiderScheduleTimeline, RiderZoneAndWorkload } from "./RiderOpsPanels";
import { RiderSidePanels } from "./RiderSidePanels";
import { RiderOpsTable } from "./RiderOpsTable";
import { riderMgmtService } from "../services/riderMgmtService";
import { RiderMgmtSummary, RiderOpsRow } from "../types/riderMgmt";
import { RIDER_CARD, RIDER_H3 } from "./riderUi";

const PAGE_SIZE = 10;

const Riders = () => {
  const [summary, setSummary] = useState<RiderMgmtSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  const [rows, setRows] = useState<RiderOpsRow[]>([]);
  const [rowsLoading, setRowsLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("All");

  const loadSummary = useCallback(async (silent = false) => {
    try {
      if (!silent) setSummaryLoading(true);
      const data = await riderMgmtService.getSummary();
      setSummary(data);
    } catch (error) {
      console.error(error);
      if (!silent) toast.error("Failed to load rider dashboard");
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary(false);
    const timer = window.setInterval(() => {
      void loadSummary(true);
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [loadSummary]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleStatusChange = useCallback((next: string) => {
    setStatus(next);
    setPage(1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setRowsLoading(true);
    (async () => {
      try {
        const res = await riderMgmtService.getRiders({
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch,
          status: status === "All" ? "all" : status,
        });
        if (cancelled) return;
        setRows(res.data);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      } catch (error) {
        console.error(error);
        if (!cancelled) toast.error("Failed to load riders");
      } finally {
        if (!cancelled) setRowsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [page, debouncedSearch, status]);

  return (
    <div className="min-h-screen space-y-4 bg-[#F8F5F7]/40 p-1 font-sans">
      <RiderBanner />

      <RiderKpis kpis={summary?.kpis} loading={summaryLoading} />

      {/* Row 1 — same as mockup: AI Prediction | GPRS Tracking */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RiderDeliveryForecastChart
          summary={summary}
          loading={summaryLoading}
        />
        <RiderGpsMap summary={summary} loading={summaryLoading} />
      </div>

      {/* Row 2 — same as mockup: Outcome | Status | Timing+Schedule | Zone/Workload */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <RiderOutcomeDonut summary={summary} loading={summaryLoading} />
        <RiderStatusGrid summary={summary} loading={summaryLoading} />

        <div className={`${RIDER_CARD} flex min-h-0 flex-col`}>
          <h3 className={`${RIDER_H3} mb-3`}>Timing &amp; SLA Management</h3>
          <RiderTimingSla
            summary={summary}
            loading={summaryLoading}
            embedded
            compact
          />
          <div className="mt-4 min-h-0 flex-1 border-t border-[#FCE7F3] pt-3">
            <RiderScheduleTimeline
              summary={summary}
              loading={summaryLoading}
              embedded
              compact
            />
          </div>
        </div>

        <RiderZoneAndWorkload
          summary={summary}
          loading={summaryLoading}
          compact
        />
      </div>

      {/* Side panels under analytics, still one row on xl */}
      <RiderSidePanels summary={summary} loading={summaryLoading} horizontal />

      <RiderOpsTable
        rows={rows}
        loading={rowsLoading}
        total={total}
        page={page}
        totalPages={totalPages}
        search={searchQuery}
        status={status}
        onSearchChange={setSearchQuery}
        onStatusChange={handleStatusChange}
        onPageChange={setPage}
      />
    </div>
  );
};

export default Riders;
