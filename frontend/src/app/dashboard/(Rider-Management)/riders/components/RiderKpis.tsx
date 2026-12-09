import {
  Bike,
  Activity,
  PackageCheck,
  Truck,
  AlertTriangle,
  Target,
} from "lucide-react";
import { RiderMgmtKpis } from "../types/riderMgmt";

interface RiderKpisProps {
  kpis?: RiderMgmtKpis | null;
  loading?: boolean;
}

function growthText(pct: number, vs: string) {
  const v = Number(pct || 0);
  const sign = v > 0 ? "+" : "";
  return `${sign}${v.toFixed(1)}% vs ${vs}`;
}

function ppText(pct: number, vs: string) {
  const v = Number(pct || 0);
  const sign = v > 0 ? "+" : "";
  return `${sign}${v.toFixed(1)} pp vs ${vs}`;
}

export function RiderKpis({ kpis, loading }: RiderKpisProps) {
  const val = (n?: number) => (loading ? "…" : String(n ?? 0));

  const cards = [
    {
      label: "Total Riders",
      value: val(kpis?.totalRiders),
      growth: growthText(kpis?.totalRidersGrowthPct || 0, "yesterday"),
      icon: Bike,
      gradient: "from-orange-500 via-orange-500 to-rose-500",
      shadow: "shadow-orange-200/60",
    },
    {
      label: "Active Now",
      value: val(kpis?.activeNow),
      growth: growthText(kpis?.activeNowGrowthPct || 0, "yesterday"),
      icon: Activity,
      gradient: "from-emerald-500 to-teal-500",
      shadow: "shadow-emerald-200/60",
    },
    {
      label: "Orders in Transit",
      value: val(kpis?.ordersInTransit),
      growth: growthText(kpis?.ordersInTransitGrowthPct || 0, "yesterday"),
      icon: Truck,
      gradient: "from-sky-500 to-blue-600",
      shadow: "shadow-sky-200/60",
    },
    {
      label: "Delivered Today",
      value: val(kpis?.deliveredToday),
      growth: growthText(kpis?.deliveredTodayGrowthPct || 0, "yesterday"),
      icon: PackageCheck,
      gradient: "from-fuchsia-500 to-pink-500",
      shadow: "shadow-pink-200/60",
    },
    {
      label: "Delayed Deliveries",
      value: val(kpis?.delayedDeliveries),
      growth: growthText(kpis?.delayedDeliveriesGrowthPct || 0, "yesterday"),
      icon: AlertTriangle,
      gradient: "from-violet-500 to-purple-600",
      shadow: "shadow-violet-200/60",
    },
    {
      label: "Delivery Success Rate",
      value: loading
        ? "…"
        : `${Number(kpis?.deliverySuccessRate || 0).toFixed(1)}%`,
      growth: ppText(kpis?.deliverySuccessRateGrowthPct || 0, "last week"),
      icon: Target,
      gradient: "from-amber-400 to-yellow-500",
      shadow: "shadow-amber-200/60",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`relative overflow-hidden rounded-2xl bg-linear-to-br ${card.gradient} p-4 text-white shadow-lg ${card.shadow}`}
          >
            <div className="absolute -top-6 -right-6 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
            <div className="relative z-10">
              <div className="mb-3 flex items-start justify-between gap-2">
                <p className="text-[11px] font-semibold tracking-wide text-white/85 uppercase">
                  {card.label}
                </p>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="text-3xl leading-none font-extrabold tracking-tight">
                {card.value}
              </p>
              <p className="mt-2 text-[11px] font-semibold text-white/90">
                {card.growth}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
