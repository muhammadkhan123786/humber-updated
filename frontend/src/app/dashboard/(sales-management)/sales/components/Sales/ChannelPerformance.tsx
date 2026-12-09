import { SalesSummary } from "../../types/sales";

const CHANNEL_STYLE: Record<
  string,
  { badge: string; bar: string; logo: string }
> = {
  ebay: {
    badge: "bg-[#FFF7ED] text-[#C2410C] ring-[#FDBA74]",
    bar: "bg-[#F59E0B]",
    logo: "eBay",
  },
  amazon: {
    badge: "bg-[#FFF7ED] text-[#9A3412] ring-[#FDBA74]",
    bar: "bg-[#F97316]",
    logo: "amz",
  },
  website: {
    badge: "bg-[#ECFDF5] text-[#047857] ring-[#6EE7B7]",
    bar: "bg-[#10B981]",
    logo: "Web",
  },
  store: {
    badge: "bg-[#EFF6FF] text-[#1D4ED8] ring-[#93C5FD]",
    bar: "bg-[#3B82F6]",
    logo: "Store",
  },
};

interface ChannelPerformanceProps {
  channels?: SalesSummary["channelPerformance"];
  loading?: boolean;
}

export function ChannelPerformance({
  channels = [],
  loading,
}: ChannelPerformanceProps) {
  const max = Math.max(...channels.map((r) => r.revenue), 1);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#E9E4F7] bg-white p-5 shadow-[0_8px_24px_rgba(91,33,182,0.06)]">
      <h3 className="text-lg font-extrabold tracking-tight text-[#6D28D9]">
        Channel Performance
      </h3>
      <p className="mt-0.5 text-xs font-medium text-slate-500">
        Sales by marketplace (last 7 days)
      </p>

      <div className="mt-4 flex-1 divide-y divide-[#F3E8FF]">
        {loading ? (
          <p className="py-4 text-sm text-slate-400">Loading channels…</p>
        ) : channels.length ? (
          channels.map((row) => {
            const style = CHANNEL_STYLE[row.source] || CHANNEL_STYLE.website;
            return (
              <div
                key={row.source}
                className="flex flex-col gap-2 py-3 first:pt-1 last:pb-0"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-1.5 text-[10px] font-black ring-1 ${style.badge}`}
                    >
                      {style.logo}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-800">
                        {row.label}
                      </p>
                      <p className="text-[11px] font-medium text-slate-500">
                        {row.orders} orders · {row.sharePct}%
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="hidden h-5 w-14 items-end gap-0.5 sm:flex">
                      {row.sparkline.map((v, i) => (
                        <span
                          key={i}
                          className={`inline-block flex-1 rounded-sm ${style.bar} opacity-70`}
                          style={{
                            height: `${Math.max(
                              3,
                              (v / Math.max(...row.sparkline, 1)) * 16,
                            )}px`,
                          }}
                        />
                      ))}
                    </div>
                    <div className="min-w-[72px] text-right">
                      <p className="text-sm font-extrabold text-slate-900">
                        £
                        {row.revenue.toLocaleString("en-GB", {
                          maximumFractionDigits: 0,
                        })}
                      </p>
                      <p
                        className={`text-[11px] font-bold ${
                          row.growthPct >= 0
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {row.growthPct >= 0 ? "+" : ""}
                        {row.growthPct.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>

                <div className="h-1.5 overflow-hidden rounded-full bg-[#EDE9FE]">
                  <div
                    className={`h-full rounded-full ${style.bar}`}
                    style={{
                      width: `${Math.max(8, (row.revenue / max) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            );
          })
        ) : (
          <p className="py-4 text-sm text-slate-400">No channel sales yet</p>
        )}
      </div>
    </div>
  );
}
