import { InvMgmtProductsPage, InvMgmtSummary } from "../types/inventoryMgmt";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/api";

function authHeaders(): HeadersInit {
  const raw =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const token = raw ? raw.replace(/^"|"$/g, "") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const inventoryMgmtService = {
  async getSummary(): Promise<InvMgmtSummary> {
    const res = await fetch(`${API_BASE}/inventory-management/summary`, {
      headers: authHeaders(),
      cache: "no-store",
    });
    if (!res.ok) throw new Error("Failed to load inventory summary");
    return res.json();
  },

  async getProducts(filters: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    warehouse?: string;
    category?: string;
    aiFilter?: string;
  }): Promise<InvMgmtProductsPage> {
    const params = new URLSearchParams();
    params.set("page", String(filters.page || 1));
    params.set("limit", String(filters.limit || 10));
    if (filters.search) params.set("search", filters.search);
    if (filters.status && filters.status !== "all")
      params.set("status", filters.status);
    if (filters.warehouse && filters.warehouse !== "all")
      params.set("warehouse", filters.warehouse);
    if (filters.category && filters.category !== "all")
      params.set("category", filters.category);
    if (filters.aiFilter && filters.aiFilter !== "all")
      params.set("aiFilter", filters.aiFilter);

    const res = await fetch(
      `${API_BASE}/inventory-management/products?${params.toString()}`,
      { headers: authHeaders(), cache: "no-store" },
    );
    if (!res.ok) throw new Error("Failed to load products");
    const json = await res.json();
    return {
      data: json.data || [],
      total: json.pagination?.total || 0,
      totalPages: json.pagination?.totalPages || 1,
      page: json.pagination?.page || 1,
      filters: json.filters || {
        warehouses: [],
        categories: [],
        statuses: [],
        aiFilters: [],
      },
    };
  },
};
