"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Plus, Bike } from "lucide-react";

const HEADER_GRADIENT = "from-[#F54900] via-[#E7000B] to-[#E60076]";

const RiderBanner: React.FC = () => {
  const router = useRouter();

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-linear-to-r ${HEADER_GRADIENT} px-4 py-3.5 text-white shadow-lg shadow-rose-200/50 md:px-5 md:py-4`}
    >
      <div className="absolute top-[-40%] right-[-6%] h-40 w-40 rounded-full bg-white/10 blur-3xl" />
      <div className="relative z-10 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-xl border border-white/30 bg-white/20 p-2 backdrop-blur-xl">
            <Bike size={20} strokeWidth={2.4} />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold tracking-tight md:text-xl">
              Rider Management
            </h1>
            <p className="mt-0.5 max-w-2xl text-xs font-medium text-white/90 sm:whitespace-normal">
              Manage riders, real-time tracking, delivery performance, and
              AI-driven dispatch insights.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => router.push("/dashboard/AddRider")}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#E7000B] shadow-md transition hover:bg-slate-50 active:scale-95"
        >
          <Plus size={14} strokeWidth={3} />
          Register New Rider
        </button>
      </div>
    </div>
  );
};

export default RiderBanner;
