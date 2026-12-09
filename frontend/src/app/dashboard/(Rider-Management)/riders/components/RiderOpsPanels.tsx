import { RiderMgmtSummary } from "../types/riderMgmt";
import { STATUS_STYLES } from "./RiderStatusPanels";
import { RIDER_CARD, RIDER_H3, RIDER_SUB } from "./riderUi";

interface Props {
  summary?: RiderMgmtSummary | null;
  loading?: boolean;
  embedded?: boolean;
  compact?: boolean;
}

const BLOCK_STYLES: Record<string, string> = {
  Completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
  "In Progress": "bg-pink-500 text-white border-pink-600",
  Upcoming: "bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]",
  Break: "bg-amber-100 text-amber-700 border-amber-200",
};

function hourLabel(h: number) {
  const hh = Math.floor(h) % 24;
  const suffix = hh >= 12 ? "PM" : "AM";
  const display = hh % 12 === 0 ? 12 : hh % 12;
  return `${display}${suffix}`;
}

function pressureBadge(pct: number) {
  if (pct >= 95)
    return { label: "Overloaded", className: "bg-rose-100 text-rose-700" };
  if (pct >= 75)
    return { label: "High", className: "bg-amber-100 text-amber-700" };
  if (pct >= 45)
    return { label: "Medium", className: "bg-sky-100 text-sky-700" };
  return { label: "Low", className: "bg-emerald-100 text-emerald-700" };
}

export function RiderScheduleTimeline({
  summary,
  loading,
  embedded,
  compact,
}: Props) {
  const schedule = summary?.schedule;
  const start = schedule?.startHour ?? 8;
  const end = schedule?.endHour ?? 20;
  const total = Math.max(1, end - start);
  const hours = Array.from({ length: total + 1 }, (_, i) => start + i);
  const nowPct = schedule
    ? ((schedule.currentHour - start) / total) * 100
    : -1;
  const riders = compact
    ? (schedule?.riders || []).slice(0, 4)
    : schedule?.riders || [];

  const body = (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-extrabold text-[#BE185D]">
          Today&apos;s Rider Schedule
        </h4>
        {!compact ? (
          <div className="flex flex-wrap gap-1.5 text-[9px] font-semibold">
            {Object.keys(BLOCK_STYLES).map((k) => (
              <span
                key={k}
                className={`rounded-full border px-1.5 py-0.5 ${BLOCK_STYLES[k]}`}
              >
                {k}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {loading ? (
        <p className="py-6 text-center text-sm text-slate-400">
          Loading schedule…
        </p>
      ) : !riders.length ? (
        <p className="py-6 text-center text-sm text-slate-400">
          No schedule data yet
        </p>
      ) : (
        <div className="overflow-x-auto">
          <div className={compact ? "min-w-[320px]" : "min-w-[640px]"}>
            <div className="flex">
              <div className={`${compact ? "w-20" : "w-36"} shrink-0`} />
              <div className="relative flex-1">
                <div className="flex justify-between text-[9px] font-semibold text-slate-400">
                  {hours
                    .filter((_, i) => !compact || i % 2 === 0)
                    .map((h) => (
                      <span key={h}>{hourLabel(h)}</span>
                    ))}
                </div>
              </div>
            </div>

            <div className="mt-1.5 space-y-1.5">
              {riders.map((r) => (
                <div key={r.riderAutoId} className="flex items-center">
                  <div
                    className={`${compact ? "w-20" : "w-36"} shrink-0 pr-1.5`}
                  >
                    <p className="truncate text-[10px] font-bold text-slate-800">
                      {compact ? r.riderAutoId : r.name}
                    </p>
                    {!compact ? (
                      <p className="text-[9px] text-slate-400">
                        {r.riderAutoId} · {r.zone}
                      </p>
                    ) : null}
                  </div>
                  <div className="relative h-7 flex-1 rounded-md bg-[#FFF7FB]">
                    {nowPct >= 0 && nowPct <= 100 ? (
                      <div
                        className="absolute top-0 bottom-0 z-10 w-px bg-pink-500"
                        style={{ left: `${nowPct}%` }}
                      />
                    ) : null}
                    {r.blocks.map((b, i) => {
                      const left = ((b.start - start) / total) * 100;
                      const width = (b.span / total) * 100;
                      if (left >= 100 || left + width <= 0) return null;
                      return (
                        <div
                          key={`${r.riderAutoId}-${i}`}
                          title={`${b.label} · ${b.status}`}
                          className={`absolute top-0.5 bottom-0.5 flex items-center overflow-hidden rounded border px-1 text-[8px] font-semibold whitespace-nowrap ${BLOCK_STYLES[b.status]}`}
                          style={{
                            left: `${Math.max(0, left)}%`,
                            width: `${Math.min(width, 100 - Math.max(0, left))}%`,
                          }}
                        >
                          {compact ? "" : b.label}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (embedded) return <div>{body}</div>;
  return <div className={RIDER_CARD}>{body}</div>;
}

export function RiderZoneAndWorkload({ summary, loading, compact }: Props) {
  const zones = summary?.zoneDemand ?? [];
  const workload = (summary?.riderWorkload ?? []).slice(0, compact ? 5 : 8);
  const levelColor: Record<string, string> = {
    High: "from-[#EC4899] to-[#F54900]",
    Medium: "from-[#F59E0B] to-[#EC4899]",
    Low: "from-[#34D399] to-[#38BDF8]",
  };
  const levelBadge: Record<string, string> = {
    High: "bg-rose-100 text-rose-700",
    Medium: "bg-amber-100 text-amber-700",
    Low: "bg-emerald-100 text-emerald-700",
  };

  return (
    <div className={`${RIDER_CARD} flex h-full flex-col`}>
      <h3 className={RIDER_H3}>Zone Demand / Rider Workload</h3>
      <p className={`${RIDER_SUB} mb-3`}>Orders, pressure &amp; load</p>

      <div
        className={`flex-1 space-y-4 ${compact ? "" : "grid gap-6 lg:grid-cols-2 lg:space-y-0"}`}
      >
        <div>
          <div className="mb-2 grid grid-cols-[1fr_auto_auto] gap-2 text-[9px] font-extrabold tracking-wide text-slate-400 uppercase">
            <span>Zone</span>
            <span>Orders</span>
            <span>Pressure</span>
          </div>
          <div className="space-y-2.5">
            {loading ? (
              <p className="py-4 text-center text-sm text-slate-400">Loading…</p>
            ) : (
              zones.map((z) => (
                <div key={z.zone}>
                  <div className="mb-1 grid grid-cols-[1fr_auto_auto] items-center gap-2 text-[11px]">
                    <span className="font-bold text-slate-700">{z.zone}</span>
                    <span className="font-extrabold text-slate-900">
                      {z.ordersToday}
                    </span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${levelBadge[z.level]}`}
                    >
                      {z.level}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#FCE7F3]">
                    <div
                      className={`h-2 rounded-full bg-linear-to-r ${levelColor[z.level]}`}
                      style={{ width: `${Math.max(4, z.demandPct)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <div className="mb-2 grid grid-cols-[1fr_auto_auto] gap-2 text-[9px] font-extrabold tracking-wide text-slate-400 uppercase">
            <span>Rider</span>
            <span>Load</span>
            <span>Pressure</span>
          </div>
          <div className="space-y-2.5">
            {loading ? (
              <p className="py-4 text-center text-sm text-slate-400">Loading…</p>
            ) : (
              workload.map((r) => {
                const pressure = pressureBadge(r.workloadPct);
                return (
                  <div key={r.riderAutoId}>
                    <div className="mb-1 grid grid-cols-[1fr_auto_auto] items-center gap-2 text-[11px]">
                      <span className="truncate font-bold text-slate-700">
                        {compact ? r.riderAutoId : r.name}
                      </span>
                      <span className="font-extrabold text-slate-900">
                        {r.workloadPct}%
                      </span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${pressure.className}`}
                      >
                        {pressure.label}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#FCE7F3]">
                      <div
                        className="h-2 rounded-full bg-linear-to-r from-[#F54900] to-[#E60076]"
                        style={{ width: `${Math.max(4, r.workloadPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
