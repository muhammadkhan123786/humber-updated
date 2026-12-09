import {
  RiderMgmtSummary,
  RiderOpsPage,
  RiderOpsRow,
} from "../types/riderMgmt";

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

export const riderMgmtService = {
  async getSummary(): Promise<RiderMgmtSummary> {
    const res = await fetch(`${API_BASE}/rider-management/summary`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error("Failed to load rider summary");
    return res.json();
  },

  async getRiders(filters: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }): Promise<RiderOpsPage> {
    const params = new URLSearchParams();
    params.set("page", String(filters.page || 1));
    params.set("limit", String(filters.limit || 10));
    if (filters.search) params.set("search", filters.search);
    if (filters.status && filters.status !== "all")
      params.set("status", filters.status);

    const res = await fetch(
      `${API_BASE}/rider-management/riders?${params.toString()}`,
      { headers: authHeaders() },
    );
    if (!res.ok) throw new Error("Failed to load riders");
    const json = await res.json();
    return {
      data: (json.data || []) as RiderOpsRow[],
      total: json.pagination?.total || 0,
      totalPages: json.pagination?.totalPages || 1,
      page: json.pagination?.page || 1,
    };
  },
};
