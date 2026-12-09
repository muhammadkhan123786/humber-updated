"use client";

import { Bell, HelpCircle } from "lucide-react";

interface HeaderProps {
  dateLabel?: string;
}

export const Header = ({ dateLabel }: HeaderProps) => {
  const today =
    dateLabel ||
    new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#6D28D9] lg:text-[30px]">
          Sales Management
        </h1>
        <p className="mt-1 text-sm font-medium text-slate-500">
          Oversee channel orders, fulfillment, and AI-assisted actions
        </p>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-[#E9E4F7] bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-[0_4px_14px_rgba(91,33,182,0.06)] md:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          {today}
        </div>
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E9E4F7] bg-white text-[#7C3AED] shadow-[0_4px_14px_rgba(91,33,182,0.06)] hover:bg-[#F5F3FF]"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E9E4F7] bg-white text-[#7C3AED] shadow-[0_4px_14px_rgba(91,33,182,0.06)] hover:bg-[#F5F3FF]"
          aria-label="Help"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-[#8B5CF6] to-[#6D28D9] text-xs font-bold text-white shadow-md shadow-[#7C3AED]/35">
          HM
        </div>
      </div>
    </div>
  );
};
