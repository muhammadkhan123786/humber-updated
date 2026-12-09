"use client";

import { Order } from "../../types/sales";
import { OrderTableRow } from "./OrderTableRow";

interface OrderTableProps {
  orders: Order[];
  onGenerateLabel: (order: Order) => void;
  onAssignDriver: (order: Order) => void;
  onEditOrder: (order: Order) => void;
  embedded?: boolean;
}

export const OrderTable = ({
  orders,
  onGenerateLabel,
  onAssignDriver,
  onEditOrder,
  embedded = false,
}: OrderTableProps) => {
  return (
    <div
      className={
        embedded
          ? "overflow-hidden rounded-xl border border-[#E9E4F7]"
          : "overflow-hidden rounded-2xl border border-[#E9E4F7] bg-white shadow-[0_8px_24px_rgba(91,33,182,0.06)]"
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1280px]">
          <thead>
            <tr className="border-b border-[#E9E4F7] bg-[#F5F3FF] text-left">
              {[
                "Order #",
                "Date",
                "Source",
                "Customer",
                "Address",
                "Items",
                "Total",
                "Payment Status",
                "Fulfillment Status",
                "Driver / Delivery",
                "AI Risk Score",
                "Actions",
              ].map((col) => (
                <th
                  key={col}
                  className="px-3 py-3 text-[10px] font-extrabold tracking-wide text-[#6D28D9]/70 uppercase whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3E8FF] bg-white">
            {orders.map((order, index) => (
              <OrderTableRow
                key={order.id}
                order={order}
                index={index}
                onGenerateLabel={onGenerateLabel}
                onAssignDriver={onAssignDriver}
                onEditOrder={onEditOrder}
              />
            ))}
          </tbody>
        </table>
      </div>
      {orders.length === 0 ? (
        <div className="bg-white px-4 py-12 text-center text-sm text-slate-400">
          No orders match your filters.
        </div>
      ) : null}
    </div>
  );
};
