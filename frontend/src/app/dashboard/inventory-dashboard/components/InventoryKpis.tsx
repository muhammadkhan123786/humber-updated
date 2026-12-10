import {
  Boxes,
  Package,
  PoundSterling,
  AlertTriangle,
  XCircle,
  Truck,
  Lock,
} from "lucide-react";
import { InvMgmtKpis } from "../types/inventoryMgmt";

interface Props {
  kpis?: InvMgmtKpis | null;
  loading?: boolean;
}

function growth(pct: number | null | undefined) {
  if (pct == null || Number.isNaN(Number(pct))) return null;
  const v = Number(pct);
  return `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
}

export function InventoryKpis({ kpis, loading }: Props) {
  const cards = [
    {
      label: "Total SKUs",
      value: loading ? "…" : Number(kpis?.totalSkus || 0).toLocaleString("en-GB"),
      growth: growth(kpis?.totalSkusGrowthPct),
      icon: Boxes,
      gradient: "from-[#FF6B6B] to-[#EE5A5A]",
    },
    {
      label: "Stock on Hand",
      value: loading
        ? "…"
        : Number(kpis?.stockOnHand || 0).toLocaleString("en-GB"),
      growth: growth(kpis?.stockOnHandGrowthPct),
      icon: Package,
      gradient: "from-[#2ECC71] to-[#27AE60]",
    },
    {
      label: "Inventory Value",
      value: loading
        ? "…"
        : `£${Number(kpis?.inventoryValue || 0).toLocaleString("en-GB", {
            maximumFractionDigits: 0,
          })}`,
      growth: growth(kpis?.inventoryValueGrowthPct),
      icon: PoundSterling,
      gradient: "from-[#5B8DEF] to-[#3B6FE0]",
    },
    {
      label: "Low Stock",
      value: loading ? "…" : String(kpis?.lowStock ?? 0),
      growth: growth(kpis?.lowStockGrowthPct),
      icon: AlertTriangle,
      gradient: "from-[#FF5FA2] to-[#E84393]",
    },
    {
      label: "Out of Stock",
      value: loading ? "…" : String(kpis?.outOfStock ?? 0),
      growth: growth(kpis?.outOfStockGrowthPct),
      icon: XCircle,
      gradient: "from-[#9B6DFF] to-[#6C5CE7]",
    },
    {
      label: "In Transit",
      value: loading
        ? "…"
        : Number(kpis?.inTransit || 0).toLocaleString("en-GB"),
      growth: growth(kpis?.inTransitGrowthPct),
      icon: Truck,
      gradient: "from-[#FFA94D] to-[#F39C12]",
    },
    {
      label: "Reserved Stock",
      value: loading
        ? "…"
        : Number(kpis?.reservedStock || 0).toLocaleString("en-GB"),
      growth: growth(kpis?.reservedStockGrowthPct),
      icon: Lock,
      gradient: "from-[#20C997] to-[#12B886]",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`relative overflow-hidden rounded-2xl bg-linear-to-br ${card.gradient} p-4 text-white shadow-lg`}
          >
            <div className="absolute -top-6 -right-6 h-20 w-20 rounded-full bg-white/10" />
            <div className="relative z-10">
              <div className="mb-2 flex items-start justify-between gap-2">
                <p className="text-[10px] font-bold tracking-wide text-white/90 uppercase">
                  {card.label}
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="text-2xl font-extrabold tracking-tight">
                {card.value}
              </p>
              {card.growth ? (
                <p className="mt-1.5 text-[11px] font-semibold text-white/90">
                  {card.growth} vs last period
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] font-semibold text-white/70">
                  No baseline yet
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
