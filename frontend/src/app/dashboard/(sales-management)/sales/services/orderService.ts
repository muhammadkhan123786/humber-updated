import { Order, SalesSummary, ShippingLabelData } from "../types/sales";
import { COURIER_SERVICES } from "../constants/salesConstants";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/api";

function authHeaders(): HeadersInit {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function normalizeOrder(o: any): Order {
  return {
    id: o.id || o._id,
    orderNumber: o.orderNumber,
    source: o.source,
    customerName: o.customerName,
    customerEmail: o.customerEmail,
    customerPhone: o.customerPhone,
    shippingAddress: o.shippingAddress || {
      line1: o.addressLine1,
      line2: o.addressLine2,
      city: o.city,
      postcode: o.postcode,
      country: o.country || "United Kingdom",
    },
    items: o.items || [],
    itemsCount: o.itemsCount,
    totalAmount: o.totalAmount,
    orderDate: o.orderDate,
    status: (o.status || o.fulfillmentStatus || "pending").toLowerCase(),
    paymentStatus: o.paymentStatus,
    fulfillmentStatus: o.fulfillmentStatus,
    driver: o.driver ?? o.driverName ?? null,
    trackingNumber: o.trackingNumber ?? null,
    aiRiskScore: o.aiRiskScore ?? 0,
    aiRiskLabel: o.aiRiskLabel || "Low",
  };
}

export const orderService = {
  async getSummary(): Promise<SalesSummary> {
    const res = await fetch(`${API_BASE}/sales-management/summary`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error("Failed to load sales summary");
    return res.json();
  },

  async getOrders(filters?: {
    source?: string;
    search?: string;
    status?: string;
    days?: string | number;
    page?: number;
    limit?: number;
  }): Promise<{ data: Order[]; total: number; totalPages: number; page: number }> {
    const params = new URLSearchParams();
    params.set("page", String(filters?.page || 1));
    params.set("limit", String(filters?.limit || 10));
    if (filters?.source && filters.source !== "all")
      params.set("source", filters.source);
    if (filters?.status && filters.status !== "all")
      params.set("status", filters.status);
    if (filters?.search) params.set("search", filters.search);
    if (filters?.days) params.set("days", String(filters.days));

    const res = await fetch(
      `${API_BASE}/sales-management/orders?${params.toString()}`,
      { headers: authHeaders() },
    );
    if (!res.ok) throw new Error("Failed to load orders");
    const json = await res.json();
    return {
      data: (json.data || []).map(normalizeOrder),
      total: json.pagination?.total || 0,
      totalPages: json.pagination?.totalPages || 1,
      page: json.pagination?.page || 1,
    };
  },

  async getOrderById(id: string): Promise<Order | null> {
    const { data } = await this.getOrders({ search: id, limit: 50 });
    return data.find((o) => o.id === id) || null;
  },

  async createOrder(payload: {
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
    source?: string;
    paymentStatus?: string;
    fulfillmentStatus?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    postcode?: string;
    country?: string;
    driverName?: string;
    items: { name: string; quantity: number; price: number }[];
  }): Promise<Order> {
    const res = await fetch(`${API_BASE}/sales-management/orders`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Failed to create order");
    }
    const json = await res.json();
    return normalizeOrder(json.data);
  },

  async updateOrder(id: string, orderData: Partial<Order>): Promise<Order> {
    const res = await fetch(`${API_BASE}/sales-management/orders/${id}`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({
        fulfillmentStatus: orderData.fulfillmentStatus,
        paymentStatus: orderData.paymentStatus,
        driverName: orderData.driver,
        trackingNumber: orderData.trackingNumber,
        items: orderData.items,
      }),
    });
    if (!res.ok) throw new Error("Failed to update order");
    const json = await res.json();
    return normalizeOrder(json.data);
  },

  async generateShippingLabel(
    data: ShippingLabelData,
  ): Promise<{ labelUrl: string; trackingNumber: string }> {
    return {
      labelUrl: `/api/labels/${data.orderNumber}.pdf`,
      trackingNumber: `TRK-${Date.now()}`,
    };
  },

  async getCourierServices(): Promise<typeof COURIER_SERVICES> {
    return COURIER_SERVICES;
  },
};
