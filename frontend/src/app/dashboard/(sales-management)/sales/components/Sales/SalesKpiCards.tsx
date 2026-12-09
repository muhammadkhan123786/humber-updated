import {
  PoundSterling,
  ShoppingBag,
  Clock3,
  Truck,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import { SalesSummary } from "../../types/sales";

interface SalesKpiCardsProps {
  kpis?: SalesSummary["kpis"] | null;
  loading?: boolean;
}

function money(n: number) {
  return `£${Number(n || 0).toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function growthText(pct: number, vs: string) {
  const v = Number(pct || 0);
  const sign = v > 0 ? "+" : "";
  return `${sign}${v.toFixed(1)}% vs ${vs}`;
}

export function SalesKpiCards({ kpis, loading }: SalesKpiCardsProps) {
  const cards = [
    {
      label: "Total Sales",
      value: loading ? "…" : money(kpis?.totalSales || 0),
      growth: growthText(kpis?.totalSalesGrowthPct || 0, "last 7 days"),
      up: (kpis?.totalSalesGrowthPct || 0) >= 0,
      icon: PoundSterling,
      cardBg: "bg-linear-to-br from-[#F5F3FF] to-[#EDE9FE]",
      border: "border-[#DDD6FE]",
      iconWrap: "bg-white/80 text-[#7C3AED] shadow-sm",
    },
    {
      label: "Orders Today",
      value: loading ? "…" : String(kpis?.ordersToday || 0),
      growth: growthText(kpis?.ordersTodayGrowthPct || 0, "yesterday"),
      up: (kpis?.ordersTodayGrowthPct || 0) >= 0,
      icon: ShoppingBag,
      cardBg: "bg-linear-to-br from-[#EEF2FF] to-[#E0E7FF]",
      border: "border-[#C7D2FE]",
      iconWrap: "bg-white/80 text-[#4F46E5] shadow-sm",
    },
    {
      label: "Pending Orders",
      value: loading ? "…" : String(kpis?.pendingOrders || 0),
      growth: growthText(kpis?.pendingOrdersGrowthPct || 0, "yesterday"),
      // decrease in pending is good → green
      up: (kpis?.pendingOrdersGrowthPct || 0) <= 0,
      icon: Clock3,
      cardBg: "bg-linear-to-br from-[#FFF7ED] to-[#FFEDD5]",
      border: "border-[#FED7AA]",
      iconWrap: "bg-white/80 text-[#EA580C] shadow-sm",
    },
    {
      label: "Ready to Ship",
      value: loading ? "…" : String(kpis?.readyToShip || 0),
      growth: growthText(kpis?.readyToShipGrowthPct || 0, "yesterday"),
      up: (kpis?.readyToShipGrowthPct || 0) >= 0,
      icon: Truck,
      cardBg: "bg-linear-to-br from-[#ECFDF5] to-[#D1FAE5]",
      border: "border-[#A7F3D0]",
      iconWrap: "bg-white/80 text-[#059669] shadow-sm",
    },
    {
      label: "Returned Orders",
      value: loading ? "…" : String(kpis?.returnedOrders || 0),
      growth: growthText(kpis?.returnedOrdersGrowthPct || 0, "yesterday"),
      up: (kpis?.returnedOrdersGrowthPct || 0) <= 0,
      icon: RotateCcw,
      cardBg: "bg-linear-to-br from-[#FFF1F2] to-[#FFE4E6]",
      border: "border-[#FECDD3]",
      iconWrap: "bg-white/80 text-[#E11D48] shadow-sm",
    },
    {
      label: "Revenue Forecast (Next 7 Days)",
      value: loading ? "…" : money(kpis?.revenueForecast7 || 0),
      growth: growthText(kpis?.revenueForecast7GrowthPct || 0, "last 7 days"),
      up: (kpis?.revenueForecast7GrowthPct || 0) >= 0,
      icon: TrendingUp,
      cardBg: "bg-linear-to-br from-[#FAF5FF] to-[#F3E8FF]",
      border: "border-[#E9D5FF]",
      iconWrap: "bg-white/80 text-[#9333EA] shadow-sm",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-3 2xl:grid-cols-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`rounded-2xl border ${card.border} ${card.cardBg} p-4 shadow-[0_8px_24px_rgba(91,33,182,0.06)]`}
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                {card.label}
              </p>
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.iconWrap}`}
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="text-[22px] leading-none font-extrabold tracking-tight text-slate-900">
              {card.value}
            </p>
            <p
              className={`mt-2 text-[11px] font-semibold ${
                card.up ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {card.growth}
            </p>
          </div>
        );
      })}
    </div>
  );
}
