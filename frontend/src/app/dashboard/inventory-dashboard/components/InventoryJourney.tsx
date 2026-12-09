import { Check, ChevronRight, GitBranch, RotateCcw, Truck } from "lucide-react";
import { InvMgmtSummary } from "../types/inventoryMgmt";

const CARD =
  "rounded-2xl border border-[#E9E4F7] bg-white p-4 shadow-[0_8px_24px_rgba(108,92,231,0.08)]";

interface Props {
  summary?: InvMgmtSummary | null;
  loading?: boolean;
}

export function InventoryJourney({ summary, loading }: Props) {
  const steps = summary?.journey ?? [];

  return (
    <div className={CARD}>
      <div className="mb-3 flex items-start gap-2">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#6C5CE7]">
          <GitBranch className="h-3.5 w-3.5" strokeWidth={2.4} />
        </span>
        <div>
          <h3 className="text-[15px] font-extrabold tracking-tight text-[#6C5CE7] md:text-base">
            Product Journey (Inventory Lifecycle)
          </h3>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
            End-to-end tracking from purchase to delivery and return.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : (
          <div className="flex min-w-max items-start">
            {steps.map((step, idx) => {
              const isLast = idx === steps.length - 1;
              const pending = step.status === "pending";

              return (
                <div key={step.key} className="flex items-start">
                  <div className="flex w-[84px] flex-col items-center text-center">
                    <StepCircle pending={pending} icon={step.icon} />
                    <p className="mt-1.5 text-[10px] leading-tight font-bold text-slate-800">
                      {step.label}
                    </p>
                    <p className="mt-0.5 min-h-[14px] text-[9px] font-medium text-slate-400">
                      {step.detail ? `(${step.detail})` : "\u00A0"}
                    </p>
                  </div>
                  {!isLast ? (
                    <div className="mt-3 flex w-4 shrink-0 items-center justify-center">
                      <ChevronRight
                        className="h-3.5 w-3.5 text-slate-300"
                        strokeWidth={2.5}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StepCircle({
  pending,
  icon,
}: {
  pending: boolean;
  icon: "check" | "truck" | "return";
}) {
  if (pending) {
    return (
      <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400">
        {icon === "return" ? (
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.4} />
        ) : (
          <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
        )}
      </div>
    );
  }

  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#22C55E] text-white shadow-[0_3px_8px_rgba(34,197,94,0.35)]">
      {icon === "truck" ? (
        <Truck className="h-3.5 w-3.5" strokeWidth={2.4} />
      ) : icon === "return" ? (
        <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.4} />
      ) : (
        <Check className="h-4 w-4" strokeWidth={3} />
      )}
    </div>
  );
}
