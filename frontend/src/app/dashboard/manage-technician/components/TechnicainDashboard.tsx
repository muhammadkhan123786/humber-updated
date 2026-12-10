"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  UserCheck,
  Briefcase,
  Star,
  Loader2,
  Settings,
  Users,
  Timer,
  Gauge,
  AlertTriangle,
  Sparkles,
  Search,
  Download,
  CalendarDays,
  ChevronDown,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import ModalForm from "./ModalForm";
import Pagination from "@/components/ui/Pagination";

const HEADER_GRADIENT = "from-[#F54900] via-[#E7000B] to-[#E60076]";
const PIE_COLORS = ["#F54900", "#10B981", "#3B82F6", "#A855F7", "#EAB308"];
const SCHEDULE_HOURS = ["9 AM", "10", "11", "12", "1 PM", "2", "3", "4", "5 PM"];
const BLOCK_COLORS = [
  "bg-[#4F39F6]",
  "bg-emerald-500",
  "bg-orange-500",
  "bg-pink-500",
  "bg-[#9810FA]",
  "bg-sky-500",
];

type DashboardSummary = {
  total: { current: number; percentage: number };
  active: { current: number; percentage: number };
  status: { available: number; busy: number; availableSharePct?: number };
  kpis: {
    activeJobs: number;
    activeJobsPercentage: number;
    avgRating: number;
    avgRatingPercentage: number | null;
    onTimeCompletion: number;
    onTimeCompletionDeltaPp: number;
    workloadUtilization: number;
    workloadUtilizationDeltaPp: number;
  };
  jobStatusCounts: { status: string; totalJobs: number }[];
  timing: {
    avgJobDurationMinutes: number;
    etaAccuracy: number;
    firstTimeFixPct: number;
    travelBufferMinutes: number;
  };
  workloadSeries: { day: string; historical: number; forecast: number }[];
  insights: {
    expectedJobsNext7Days: number;
    peakDays: string[];
    overloadZone: string | null;
  };
  specializationCoverage: { name: string; value: number }[];
  availabilityToday: Record<string, number>;
  urgentAttention: string[];
  recommendations: string[];
  schedule: {
    technicianId: string;
    name: string;
    blocks: { label: string; start: number; span: number; status: string }[];
  }[];
  technicians: {
    technicianId: string;
    employeeId: string;
    name: string;
    zone: string;
    workload: number;
    jobsToday: number;
    nextJob: string;
    avgTime: string;
    sla: string;
    uiStatus: string;
    rating: number;
    phone: string;
    specs: string[];
  }[];
};

function pctLabel(
  n: number | null | undefined,
  suffix = "% vs last month",
) {
  if (n == null || Number.isNaN(Number(n))) return "";
  const v = Number(n);
  return `${v >= 0 ? "+" : ""}${v}${suffix}`;
}

function ppLabel(n: number | undefined) {
  const v = Number(n ?? 0);
  return `${v >= 0 ? "+" : ""}${v} pp vs last month`;
}

function workloadRisk(pct: number) {
  if (pct >= 95)
    return { label: "Overloaded", className: "text-rose-600 bg-rose-50" };
  if (pct >= 80)
    return { label: "High Load", className: "text-orange-600 bg-orange-50" };
  if (pct >= 45)
    return { label: "Balanced", className: "text-emerald-600 bg-emerald-50" };
  return { label: "Underutilized", className: "text-sky-600 bg-sky-50" };
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    Available: "bg-emerald-50 text-emerald-700 border-emerald-100",
    "On Job": "bg-blue-50 text-blue-700 border-blue-100",
    Traveling: "bg-violet-50 text-violet-700 border-violet-100",
    Break: "bg-orange-50 text-orange-700 border-orange-100",
    "Off Duty": "bg-slate-100 text-slate-600 border-slate-200",
    Busy: "bg-blue-50 text-blue-700 border-blue-100",
  };
  return map[status] || "bg-slate-50 text-slate-600 border-slate-200";
}

function slaColor(sla: string) {
  if (sla === "High") return "text-rose-600";
  if (sla === "Medium") return "text-orange-500";
  return "text-emerald-600";
}

function statusDot(status: string) {
  const map: Record<string, string> = {
    Assigned: "bg-indigo-500",
    "En Route": "bg-violet-500",
    "In Progress": "bg-blue-500",
    Paused: "bg-amber-500",
    Completed: "bg-emerald-500",
    Overdue: "bg-rose-500",
  };
  return map[status] || "bg-slate-400";
}

function StarRating({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={12}
          className={i <= Math.round(value) ? "text-amber-400" : "text-slate-200"}
          fill={i <= Math.round(value) ? "currentColor" : "none"}
        />
      ))}
      <span className="ml-1 text-xs font-bold text-slate-700">
        {Number(value || 0).toFixed(1)}
      </span>
    </div>
  );
}

const PAGE_SIZE = 5;

const TechnicianDashboard = () => {
  const router = useRouter();
  const [technicians, setTechnicians] = useState<any[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTechnician, setSelectedTechnician] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [zoneFilter, setZoneFilter] = useState("All");
  const [specFilter, setSpecFilter] = useState("All");

  const fetchSummary = useCallback(async () => {
    try {
      const headers = {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      };
      const summaryRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/technicians/summary`,
        { headers },
      );
      const summaryResult = await summaryRes.json();
      if (summaryResult && !summaryResult.message) {
        setSummary(summaryResult as DashboardSummary);
      }
    } catch (error) {
      console.error("Error fetching summary:", error);
    }
  }, []);

  const fetchTechnicians = useCallback(async (page = 1, search = "") => {
    try {
      setLoading(true);
      const headers = {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      };
      let url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/technicians?page=${page}&limit=${PAGE_SIZE}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;

      const techRes = await fetch(url, { headers });
      const techResult = await techRes.json();

      if (techResult.success) {
        setTechnicians(techResult.data || []);
        setTotalPages(techResult.pagination?.totalPages || 1);
        setTotalCount(techResult.pagination?.total || 0);
        setCurrentPage(page);
      }
    } catch (error) {
      console.error("Error fetching technicians:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    const t = setTimeout(() => {
      const next = searchTerm.trim();
      setDebouncedSearch((prev) => {
        if (prev !== next) setCurrentPage(1);
        return next;
      });
    }, 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  useEffect(() => {
    fetchTechnicians(currentPage, debouncedSearch);
  }, [fetchTechnicians, currentPage, debouncedSearch]);

  const analyticsById = useMemo(() => {
    const map = new Map<string, DashboardSummary["technicians"][number]>();
    (summary?.technicians || []).forEach((row) => {
      map.set(row.technicianId, row);
    });
    return map;
  }, [summary]);

  const enriched = useMemo(() => {
    return technicians.map((t) => {
      const row = analyticsById.get(String(t._id));
      const name =
        row?.name ||
        t.fullName ||
        `${t.personId?.firstName || ""} ${t.personId?.lastName || ""}`.trim();
      const specs =
        row?.specs?.length
          ? row.specs
          : t.specializationIds
              ?.map((s: any) => s.MasterServiceType || s.name)
              .filter(Boolean) || [];

      return {
        ...t,
        displayName: name || "Technician",
        specs,
        zone: row?.zone || "—",
        workload: row?.workload ?? 0,
        rating: row?.rating ?? Number(t.additionalInformation?.rating) ?? 0,
        jobsToday: row?.jobsToday ?? 0,
        nextJob: row?.nextJob || "—",
        avgTime: row?.avgTime || "—",
        sla: row?.sla || "Low",
        uiStatus: row?.uiStatus || t.technicianStatus || "Available",
        phone:
          row?.phone ||
          t.contactId?.mobileNumber ||
          t.contactId?.phoneNumber ||
          "—",
      };
    });
  }, [technicians, analyticsById]);

  const filteredRows = useMemo(() => {
    return enriched.filter((t) => {
      if (
        statusFilter !== "All" &&
        t.uiStatus !== statusFilter &&
        t.technicianStatus !== statusFilter
      )
        return false;
      if (zoneFilter !== "All" && t.zone !== zoneFilter) return false;
      if (specFilter !== "All" && !t.specs.includes(specFilter)) return false;
      return true;
    });
  }, [enriched, statusFilter, zoneFilter, specFilter]);

  const zones = useMemo(
    () =>
      Array.from(
        new Set(
          (summary?.technicians || [])
            .map((t) => t.zone)
            .filter((z) => z && z !== "—"),
        ),
      ),
    [summary],
  );
  const specs = useMemo(
    () =>
      Array.from(
        new Set((summary?.technicians || []).flatMap((t) => t.specs || [])),
      ),
    [summary],
  );

  const refreshAll = async () => {
    await Promise.all([
      fetchSummary(),
      fetchTechnicians(currentPage, debouncedSearch),
    ]);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this technician?"))
      return;
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/technicians/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );
      const result = await response.json();
      if (result.success) refreshAll();
    } catch (error) {
      console.error("Delete error:", error);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedTechnician(null);
    refreshAll();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(searchTerm.trim());
    setCurrentPage(1);
  };

  const showingFrom =
    totalCount === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const showingTo = Math.min(currentPage * PAGE_SIZE, totalCount);

  const kpis = summary?.kpis;
  const chartData = summary?.workloadSeries || [];
  const pieData = summary?.specializationCoverage || [];
  const jobStatusCounts = summary?.jobStatusCounts || [];
  const scheduleRows = summary?.schedule || [];
  const insights = summary?.insights;
  const timing = summary?.timing;
  const availability = summary?.availabilityToday || {};
  const urgent = summary?.urgentAttention || [];
  const recommendations = summary?.recommendations || [];

  return (
    <div className="min-h-screen space-y-6 bg-transparent p-1 font-sans">
      <AnimatePresence>
        {isModalOpen && (
          <ModalForm
            onClose={handleCloseModal}
            initialData={selectedTechnician}
          />
        )}
      </AnimatePresence>

      <div
        className={`relative overflow-hidden rounded-2xl bg-linear-to-r ${HEADER_GRADIENT} px-4 py-3.5 text-white shadow-lg shadow-rose-200/50 md:px-5 md:py-4`}
      >
        <div className="absolute top-[-40%] right-[-6%] h-40 w-40 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-xl border border-white/30 bg-white/20 p-2 backdrop-blur-xl">
              <motion.div
                animate={{ rotate: [0, 8, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
              >
                <Settings size={20} strokeWidth={2.4} />
              </motion.div>
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold tracking-tight md:text-xl">
                Technician Management
              </h1>
              <p className="mt-0.5 max-w-xl truncate text-xs font-medium text-white/90 sm:whitespace-normal">
                Manage your technical workforce, workloads, schedules and field
                performance with AI-driven insights.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedTechnician(null);
              setIsModalOpen(true);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#E7000B] shadow-md transition hover:bg-slate-50 active:scale-95"
          >
            <Plus size={14} strokeWidth={3} />
            Register New Technician
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {[
          {
            title: "Total Technicians",
            value: loading ? "…" : summary?.total?.current ?? 0,
            pct: pctLabel(summary?.total?.percentage),
            icon: Users,
            gradient: "from-orange-500 via-orange-500 to-rose-500",
          },
          {
            title: "Available Now",
            value: loading ? "…" : summary?.status?.available ?? 0,
            pct: loading
              ? ""
              : `${summary?.status?.availableSharePct ?? 0}% of team`,
            icon: UserCheck,
            gradient: "from-emerald-500 to-teal-500",
          },
          {
            title: "Active Jobs",
            value: loading ? "…" : kpis?.activeJobs ?? 0,
            pct: pctLabel(kpis?.activeJobsPercentage),
            icon: Briefcase,
            gradient: "from-sky-500 to-blue-600",
          },
          {
            title: "Avg. Rating",
            value: loading ? "…" : Number(kpis?.avgRating ?? 0).toFixed(2),
            pct: pctLabel(kpis?.avgRatingPercentage),
            icon: Star,
            gradient: "from-fuchsia-500 to-pink-500",
          },
          {
            title: "On-Time Completion",
            value: loading ? "…" : `${kpis?.onTimeCompletion ?? 0}%`,
            pct: ppLabel(kpis?.onTimeCompletionDeltaPp),
            icon: Timer,
            gradient: "from-violet-500 to-purple-600",
          },
          {
            title: "Workload Utilization",
            value: loading ? "…" : `${kpis?.workloadUtilization ?? 0}%`,
            pct: ppLabel(kpis?.workloadUtilizationDeltaPp),
            icon: Gauge,
            gradient: "from-amber-400 to-yellow-500",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`relative overflow-hidden rounded-2xl bg-linear-to-br ${card.gradient} p-4 text-white shadow-lg`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-white/85">
                    {card.title}
                  </p>
                  <p className="mt-2 text-3xl font-extrabold">{card.value}</p>
                  <p className="mt-2 text-[11px] font-medium text-white/80">
                    {card.pct}
                  </p>
                </div>
                <div className="rounded-xl bg-white/20 p-2.5 backdrop-blur-sm">
                  <Icon size={20} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm xl:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">
              AI Workload Prediction
            </h3>
            <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-bold text-violet-700">
              7-day forecast
            </span>
          </div>
          <div className="h-52">
            {chartData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="#94A3B8" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#94A3B8" allowDecimals={false} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="historical"
                    stroke="#64748B"
                    strokeWidth={2}
                    dot={false}
                    name="Historical"
                  />
                  <Line
                    type="monotone"
                    dataKey="forecast"
                    stroke="#7C3AED"
                    strokeWidth={2.5}
                    strokeDasharray="5 4"
                    dot={false}
                    name="Forecast"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No workload history yet
              </div>
            )}
          </div>
          <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
            <li>
              • Expected jobs next 7 days:{" "}
              <strong>{insights?.expectedJobsNext7Days ?? 0}</strong>
            </li>
            <li>
              • Peak demand likely on{" "}
              <strong>
                {(insights?.peakDays || []).length
                  ? insights?.peakDays.join("–")
                  : "—"}
              </strong>
            </li>
            <li>
              • Overload risk in{" "}
              <strong>{insights?.overloadZone || "—"}</strong>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm xl:col-span-3">
          <h3 className="mb-4 text-sm font-bold text-slate-800">
            Technician Jobs Status
          </h3>
          <div className="space-y-2.5">
            {jobStatusCounts.length ? (
              jobStatusCounts.map((row) => (
                <div
                  key={row.status}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${statusDot(row.status)}`}
                    />
                    <span className="text-slate-600">{row.status}</span>
                  </div>
                  <span className="font-bold text-slate-800">{row.totalJobs}</span>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No jobs yet</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm xl:col-span-4">
          <h3 className="mb-3 text-sm font-bold text-slate-800">
            Timing & Schedule Management
          </h3>
          <div className="mb-4 grid grid-cols-2 gap-3">
            {[
              ["Avg Job Duration", `${timing?.avgJobDurationMinutes ?? 0} min`],
              ["ETA Accuracy", `${timing?.etaAccuracy ?? 0}%`],
              ["First-Time Fix", `${timing?.firstTimeFixPct ?? 0}%`],
              ["Travel Buffer", `${timing?.travelBufferMinutes ?? 0} min`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-50 px-3 py-2">
                <p className="text-[10px] font-semibold uppercase text-slate-400">
                  {k}
                </p>
                <p className="text-sm font-bold text-slate-800">{v}</p>
              </div>
            ))}
          </div>
          <div className="overflow-x-auto">
            <div className="mb-1 grid grid-cols-[72px_repeat(9,minmax(28px,1fr))] gap-1 text-[9px] font-semibold text-slate-400">
              <span />
              {SCHEDULE_HOURS.map((h) => (
                <span key={h} className="text-center">
                  {h}
                </span>
              ))}
            </div>
            <div className="space-y-2">
              {scheduleRows.length ? (
                scheduleRows.map((row) => (
                  <div
                    key={row.technicianId}
                    className="grid grid-cols-[72px_repeat(9,minmax(28px,1fr))] items-center gap-1"
                  >
                    <span className="truncate text-[11px] font-semibold text-slate-700">
                      {row.name
                        .split(" ")
                        .map((p, i, arr) =>
                          i === 0 ? `${p[0]}.` : i === arr.length - 1 ? p : "",
                        )
                        .filter(Boolean)
                        .join(" ")}
                    </span>
                    <div className="relative col-span-9 h-7 rounded-md bg-slate-100">
                      {row.blocks.map((b, i) => (
                        <div
                          key={`${row.technicianId}-${i}`}
                          className={`absolute top-1 bottom-1 overflow-hidden rounded-md px-1 text-[9px] font-bold leading-5 text-white ${BLOCK_COLORS[i % BLOCK_COLORS.length]}`}
                          style={{
                            left: `${(b.start / 9) * 100}%`,
                            width: `${Math.max((b.span / 9) * 100, 8)}%`,
                          }}
                          title={`${b.label} · ${b.status}`}
                        >
                          {b.label}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No schedule for today</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm lg:col-span-4">
          <h3 className="mb-4 text-sm font-bold text-slate-800">
            Workload by Technician
          </h3>
          <div className="space-y-3">
            {(summary?.technicians || []).slice(0, 8).map((t) => {
              const risk = workloadRisk(t.workload);
              return (
                <div key={t.technicianId}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{t.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${risk.className}`}
                    >
                      {t.workload}% · {risk.label}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-linear-to-r from-[#4F39F6] to-[#9810FA]"
                      style={{ width: `${t.workload}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {!summary?.technicians?.length && (
              <p className="text-sm text-slate-400">No technician workload yet</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm lg:col-span-3">
          <h3 className="mb-2 text-sm font-bold text-slate-800">
            Specialization Coverage
          </h3>
          <div className="mx-auto h-44 w-full">
            {pieData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No specialization data
              </div>
            )}
          </div>
          <div className="mt-1 flex flex-wrap gap-2">
            {pieData.map((s, i) => (
              <span
                key={s.name}
                className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-600"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}
                />
                {s.name} ({s.value})
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm lg:col-span-2">
          <h3 className="mb-3 text-sm font-bold text-slate-800">
            Availability Today
          </h3>
          <div className="space-y-2.5 text-sm">
            {[
              ["Available", "bg-emerald-500"],
              ["On Job", "bg-blue-500"],
              ["Traveling", "bg-violet-500"],
              ["Break", "bg-orange-400"],
              ["Off Duty", "bg-slate-400"],
            ].map(([label, color]) => (
              <div key={label} className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-600">
                  <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
                  {label}
                </div>
                <span className="font-bold text-slate-800">
                  {availability[label] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-rose-100 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-sm font-bold text-rose-700">
              <AlertTriangle size={16} />
              Urgent Attention
            </div>
            {urgent.length ? (
              <ul className="space-y-2 text-xs text-slate-600">
                {urgent.map((item) => (
                  <li
                    key={item}
                    className="rounded-lg bg-rose-50 px-3 py-2"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400">No urgent items</p>
            )}
          </div>
          <div className="rounded-2xl border border-violet-100 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center gap-2 text-sm font-bold text-violet-700">
              <Sparkles size={16} />
              AI Recommended Actions
            </div>
            {recommendations.length ? (
              <ul className="space-y-2 text-xs text-slate-600">
                {recommendations.map((item) => (
                  <li
                    key={item}
                    className="rounded-lg bg-violet-50 px-3 py-2"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400">No recommendations</p>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Technicians</h2>
            <p className="text-xs text-slate-500">
              Showing {showingFrom}-{showingTo} of {totalCount} technicians
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center"
        >
          <div className="relative min-w-0 flex-1">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search technicians by name..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-10 text-sm outline-none focus:border-[#4F39F6] focus:bg-white focus:ring-2 focus:ring-[#4F39F6]/20"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600"
            >
              <CalendarDays size={16} /> Today
            </button>
            <select
              value={specFilter}
              onChange={(e) => {
                setSpecFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600"
            >
              <option value="All">All Specializations</option>
              {specs.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600"
            >
              <option value="All">All Statuses</option>
              {["Available", "On Job", "Traveling", "Break", "Off Duty"].map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ),
              )}
            </select>
            <select
              value={zoneFilter}
              onChange={(e) => {
                setZoneFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600"
            >
              <option value="All">All Zones</option>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              <Download size={16} /> Export
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard/technician-assignment")}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-linear-to-r from-[#4F39F6] to-[#9810FA] px-4 text-sm font-bold text-white shadow-md"
            >
              <Plus size={16} /> Assign Job
            </button>
          </div>
        </form>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <Loader2 className="animate-spin text-[#E7000B]" size={40} />
            <p className="text-sm font-semibold text-slate-400">
              Fetching technician data...
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full min-w-[1200px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-black tracking-wide text-slate-400 uppercase">
                  {[
                    "ID",
                    "Name",
                    "Specialization",
                    "Contact",
                    "Current Zone",
                    "Jobs Today",
                    "Workload %",
                    "Next Job",
                    "Status",
                    "Avg Time/Job",
                    "SLA Risk",
                    "Rating",
                    "Actions",
                  ].map((h) => (
                    <th key={h} className="px-3 py-3 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((t) => (
                  <tr
                    key={t._id}
                    className="border-b border-slate-50 text-sm hover:bg-slate-50/60"
                  >
                    <td className="px-3 py-3">
                      <span className="rounded-lg bg-orange-50 px-2 py-1 text-[10px] font-bold text-orange-600">
                        {t.employeeId}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-br from-orange-500 to-pink-500 text-[11px] font-bold text-white">
                          {(t.displayName[0] || "T").toUpperCase()}
                        </div>
                        <span className="font-semibold text-slate-800">
                          {t.displayName}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex max-w-[140px] flex-wrap gap-1">
                        {t.specs.map((s: string) => (
                          <span
                            key={s}
                            className="rounded-full bg-violet-50 px-2 py-0.5 text-[9px] font-bold text-violet-700"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs whitespace-nowrap text-slate-600">
                      {t.phone}
                    </td>
                    <td className="px-3 py-3 text-xs font-medium whitespace-nowrap text-slate-700">
                      {t.zone}
                    </td>
                    <td className="px-3 py-3 text-center font-bold text-slate-800">
                      {t.jobsToday}
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700">
                        {t.workload}%
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">
                      {t.nextJob}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusBadge(t.uiStatus)}`}
                      >
                        {t.uiStatus}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">
                      {t.avgTime}
                    </td>
                    <td className={`px-3 py-3 text-xs font-bold ${slaColor(t.sla)}`}>
                      {t.sla}
                    </td>
                    <td className="px-3 py-3">
                      <StarRating value={t.rating} />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTechnician(t);
                            setIsModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-[#4F39F6] hover:text-white"
                        >
                          Details <ChevronDown size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(t._id)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!filteredRows.length && (
                  <tr>
                    <td
                      colSpan={13}
                      className="px-3 py-12 text-center text-sm text-slate-400"
                    >
                      No technicians match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {!loading && totalPages > 1 ? (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        ) : null}
      </div>
    </div>
  );
};

export default TechnicianDashboard;
