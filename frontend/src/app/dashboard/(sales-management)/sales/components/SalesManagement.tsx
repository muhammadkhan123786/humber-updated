"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Header } from "./Sales/Header";
import { Filters } from "./Sales/Filters";
import { OrderTable } from "./Sales/OrderTable";
import { EditOrderDialog } from "./Sales/EditOrderDialog";
import { CreateOrderDialog } from "./Sales/CreateOrderDialog";
import { AssignDriverDialog } from "./Sales/AssignDriverDialog";
import CourierLabelDialog from "./Sales/CourierLabelDialog";
import { SalesKpiCards } from "./Sales/SalesKpiCards";
import { AiSalesChart } from "./Sales/AiSalesChart";
import { ChannelPerformance } from "./Sales/ChannelPerformance";
import { SalesSideWidgets } from "./Sales/SalesSideWidgets";
import { Order, OrderStatus, SalesSummary } from "../types/sales";
import { orderService } from "../services/orderService";
import Pagination from "@/components/ui/Pagination";

const PAGE_SIZE = 10;

export default function SalesManagement() {
  const [selectedSource, setSelectedSource] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [dateRange, setDateRange] = useState("7");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showLabelDialog, setShowLabelDialog] = useState(false);
  const [showDriverDialog, setShowDriverDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSummary = useCallback(async () => {
    try {
      const summaryData = await orderService.getSummary();
      setSummary(summaryData);
    } catch (error) {
      console.error(error);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const ordersData = await orderService.getOrders({
        source: selectedSource,
        status: selectedStatus,
        search: searchTerm,
        days: dateRange,
        page: currentPage,
        limit: PAGE_SIZE,
      });
      setOrders(ordersData.data);
      setTotalOrders(ordersData.total);
      setTotalPages(ordersData.totalPages || 1);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load sales management data");
    } finally {
      setLoading(false);
    }
  }, [selectedSource, selectedStatus, searchTerm, dateRange, currentPage]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchOrders();
    }, 250);
    return () => clearTimeout(t);
  }, [fetchOrders]);

  const handleSourceChange = (value: string) => {
    setSelectedSource(value);
    setCurrentPage(1);
  };

  const handleStatusChange = (value: string) => {
    setSelectedStatus(value);
    setCurrentPage(1);
  };

  const handleDateRangeChange = (value: string) => {
    setDateRange(value);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const refreshAll = async () => {
    await Promise.all([fetchSummary(), fetchOrders()]);
  };

  const handleGenerateLabel = (order: Order) => {
    setSelectedOrder(order);
    setShowLabelDialog(true);
  };

  const handleAssignDriver = (order: Order) => {
    setSelectedOrder(order);
    setShowDriverDialog(true);
  };

  const handleEditOrder = (order: Order) => {
    setSelectedOrder(order);
    setShowEditDialog(true);
  };

  const handleAssignDriverConfirm = async () => {
    if (!selectedOrder || !selectedDriverId) return;
    try {
      await orderService.updateOrder(selectedOrder.id, {
        driver: selectedDriverId,
        trackingNumber: `TRK-${Date.now()}`,
      });
      toast.success(`Driver assigned to ${selectedOrder.orderNumber}`);
      setShowDriverDialog(false);
      setSelectedOrder(null);
      setSelectedDriverId("");
      refreshAll();
    } catch {
      toast.error("Failed to assign driver");
    }
  };

  const handleEditOrderSave = async (
    orderId: string,
    status: OrderStatus,
    driver: string,
    items: any[],
  ) => {
    try {
      const fulfillmentStatus = (status.charAt(0).toUpperCase() +
        status.slice(1)) as any;
      await orderService.updateOrder(orderId, {
        fulfillmentStatus,
        driver,
        items,
      });
      toast.success("Order updated successfully!");
      setShowEditDialog(false);
      setSelectedOrder(null);
      refreshAll();
    } catch {
      toast.error("Failed to update order");
    }
  };

  const handleCreateOrder = async (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    source: string;
    paymentStatus: string;
    fulfillmentStatus: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    postcode: string;
    country: string;
    items: { name: string; quantity: number; price: number }[];
  }) => {
    await orderService.createOrder(payload);
    toast.success("Order created successfully");
    setCurrentPage(1);
    await refreshAll();
  };

  const showingFrom =
    totalOrders === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const showingTo = Math.min(currentPage * PAGE_SIZE, totalOrders);

  return (
    <div className="space-y-5 rounded-2xl bg-[#F8F5FF]/60 p-1">
      <Header />

      <SalesKpiCards kpis={summary?.kpis} loading={loading && !summary} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <AiSalesChart
            series={summary?.chartSeries}
            insights={summary?.insights}
            loading={loading && !summary}
          />
        </div>
        <div className="xl:col-span-4">
          <ChannelPerformance
            channels={summary?.channelPerformance}
            loading={loading && !summary}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-9">
          <div className="rounded-2xl border border-[#E9E4F7] bg-white p-4 shadow-[0_8px_24px_rgba(91,33,182,0.06)] md:p-5">
            <div className="mb-4">
              <h2 className="text-lg font-extrabold tracking-tight text-[#6D28D9]">
                Orders
              </h2>
              <p className="text-xs font-medium text-slate-500">
                Showing {showingFrom}-{showingTo} of {totalOrders} orders
              </p>
            </div>

            <div className="mb-4">
              <Filters
                searchTerm={searchTerm}
                onSearchChange={handleSearchChange}
                selectedSource={selectedSource}
                onSourceChange={handleSourceChange}
                selectedStatus={selectedStatus}
                onStatusChange={handleStatusChange}
                dateRange={dateRange}
                onDateRangeChange={handleDateRangeChange}
                onCreateOrder={() => setShowCreateDialog(true)}
                onExport={() =>
                  toast.message("Export uses current filtered list")
                }
              />
            </div>

            <OrderTable
              orders={orders}
              embedded
              onGenerateLabel={handleGenerateLabel}
              onAssignDriver={handleAssignDriver}
              onEditOrder={handleEditOrder}
            />

            {totalPages > 1 ? (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                variant="purple"
              />
            ) : null}
          </div>
        </div>

        <div className="xl:col-span-3">
          <SalesSideWidgets
            alerts={summary?.inventoryAlerts}
            recommendations={summary?.recommendations}
          />
        </div>
      </div>

      {selectedOrder && (
        <CourierLabelDialog
          open={showLabelDialog}
          onClose={() => {
            setShowLabelDialog(false);
            setSelectedOrder(null);
          }}
          order={{
            id: selectedOrder.id,
            orderNumber: selectedOrder.orderNumber,
            customer: {
              name: selectedOrder.customerName,
              email: selectedOrder.customerEmail,
              phone: selectedOrder.customerPhone,
              address:
                selectedOrder.shippingAddress.line1 +
                (selectedOrder.shippingAddress.line2
                  ? `, ${selectedOrder.shippingAddress.line2}`
                  : ""),
              city: selectedOrder.shippingAddress.city,
              postcode: selectedOrder.shippingAddress.postcode,
            },
            items: selectedOrder.items,
            total: selectedOrder.totalAmount,
          }}
        />
      )}

      <AssignDriverDialog
        open={showDriverDialog}
        onClose={() => setShowDriverDialog(false)}
        order={selectedOrder}
        selectedDriverId={selectedDriverId}
        onDriverSelect={setSelectedDriverId}
        onAssign={handleAssignDriverConfirm}
      />

      <EditOrderDialog
        open={showEditDialog}
        onClose={() => setShowEditDialog(false)}
        order={selectedOrder}
        onSave={handleEditOrderSave}
      />

      <CreateOrderDialog
        open={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onCreate={handleCreateOrder}
      />
    </div>
  );
}
