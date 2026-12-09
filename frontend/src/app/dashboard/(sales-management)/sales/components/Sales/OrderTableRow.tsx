"use client";

import { MoreVertical } from "lucide-react";
import { Order } from "../../types/sales";
import { SALES_SOURCES } from "../../constants/salesConstants";

interface OrderTableRowProps {
  order: Order;
  index: number;
  onGenerateLabel: (order: Order) => void;
  onAssignDriver: (order: Order) => void;
  onEditOrder: (order: Order) => void;
}

function paymentBadge(order: Order) {
  const status = order.paymentStatus || "Pending";
  const map: Record<string, string> = {
    Paid: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
    Pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
    Failed: "bg-rose-50 text-rose-700 ring-1 ring-rose-100",
    Refunded: "bg-slate-50 text-slate-600 ring-1 ring-slate-100",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${map[status] || map.Pending}`}
    >
      {status}
    </span>
  );
}

function fulfillmentBadge(order: Order) {
  const status =
    order.fulfillmentStatus ||
    (order.status
      ? order.status.charAt(0).toUpperCase() + order.status.slice(1)
      : "Pending");
  const map: Record<string, string> = {
    Pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
    Processing: "bg-sky-50 text-sky-700 ring-1 ring-sky-100",
    Packed: "bg-violet-50 text-violet-700 ring-1 ring-violet-100",
    Shipped: "bg-blue-50 text-blue-700 ring-1 ring-blue-100",
    Delivered: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
    Returned: "bg-rose-50 text-rose-700 ring-1 ring-rose-100",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${map[status] || "bg-slate-50 text-slate-600 ring-1 ring-slate-100"}`}
    >
      {status}
    </span>
  );
}

function aiRiskBadge(order: Order) {
  const score = Number(order.aiRiskScore || 0);
  const label = order.aiRiskLabel || "Low";
  if (label.toLowerCase().includes("delay")) {
    return (
      <span className="inline-flex whitespace-nowrap rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-100">
        Delay Risk {score}%
      </span>
    );
  }
  if (label.toLowerCase().includes("fraud")) {
    return (
      <span className="inline-flex whitespace-nowrap rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-100">
        Fraud Risk {score}%
      </span>
    );
  }
  if (label.toLowerCase().includes("return")) {
    return (
      <span className="inline-flex whitespace-nowrap rounded-lg bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 ring-1 ring-rose-100">
        Return Risk {score}%
      </span>
    );
  }
  const tone =
    score >= 40
      ? "text-amber-700 bg-amber-50 ring-amber-100"
      : score >= 20
        ? "text-sky-700 bg-sky-50 ring-sky-100"
        : "text-emerald-700 bg-emerald-50 ring-emerald-100";
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-bold ring-1 ${tone}`}
    >
      {label} ({score}%)
    </span>
  );
}

export const OrderTableRow = ({
  order,
  onEditOrder,
  onAssignDriver,
  onGenerateLabel,
}: OrderTableRowProps) => {
  const source = SALES_SOURCES.find((s) => s.value === order.source);
  const itemsCount =
    order.itemsCount ?? order.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <tr className="hover:bg-[#F8F5FF]/80">
      <td className="px-3 py-3">
        <p className="text-sm font-bold text-slate-900">{order.orderNumber}</p>
      </td>
      <td className="px-3 py-3 text-sm text-slate-600 whitespace-nowrap">
        <p className="font-medium">
          {new Date(order.orderDate).toLocaleDateString("en-GB")}
        </p>
        <p className="text-[11px] text-slate-400">
          {new Date(order.orderDate).toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </td>
      <td className="px-3 py-3">
        <span
          className={[
            "inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold",
            order.source === "ebay"
              ? "bg-[#FFF7ED] text-[#C2410C]"
              : order.source === "amazon"
                ? "bg-[#FFF7ED] text-[#9A3412]"
                : order.source === "store"
                  ? "bg-[#EFF6FF] text-[#1D4ED8]"
                  : "bg-[#ECFDF5] text-[#047857]",
          ].join(" ")}
        >
          {source?.label || order.source}
        </span>
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-[#8B5CF6] to-[#6D28D9] text-[10px] font-bold text-white shadow-sm">
            {(order.customerName?.[0] || "C").toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              {order.customerName}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {order.customerEmail}
            </p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 text-xs text-slate-600">
        <p className="max-w-[170px] truncate font-medium">
          {order.shippingAddress.line1}
        </p>
        <p className="text-slate-400">
          {order.shippingAddress.city}, {order.shippingAddress.postcode}
        </p>
      </td>
      <td className="px-3 py-3 text-xs font-semibold whitespace-nowrap text-slate-700">
        {itemsCount} item{itemsCount === 1 ? "" : "s"}
      </td>
      <td className="px-3 py-3 text-sm font-extrabold whitespace-nowrap text-slate-900">
        £{Number(order.totalAmount || 0).toFixed(2)}
      </td>
      <td className="px-3 py-3">{paymentBadge(order)}</td>
      <td className="px-3 py-3">{fulfillmentBadge(order)}</td>
      <td className="px-3 py-3 text-sm whitespace-nowrap text-slate-600">
        {order.driver ? (
          <span className="font-medium">{order.driver}</span>
        ) : (
          <span className="italic text-slate-400">Not assigned</span>
        )}
      </td>
      <td className="px-3 py-3">{aiRiskBadge(order)}</td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onEditOrder(order)}
            className="rounded-lg border border-[#E9E4F7] bg-white px-2.5 py-1.5 text-xs font-bold text-[#6D28D9] hover:bg-[#F5F3FF]"
          >
            Details
          </button>
          <button
            type="button"
            onClick={() =>
              order.driver ? onGenerateLabel(order) : onAssignDriver(order)
            }
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E9E4F7] text-slate-500 hover:bg-[#F5F3FF] hover:text-[#6D28D9]"
            aria-label="More actions"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
};
