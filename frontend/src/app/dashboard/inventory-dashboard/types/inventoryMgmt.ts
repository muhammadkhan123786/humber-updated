export type InvStockStatus =
  | "In Stock"
  | "Low Stock"
  | "Out of Stock"
  | "Overstock";

export interface InvMgmtKpis {
  totalSkus: number;
  totalSkusGrowthPct: number | null;
  stockOnHand: number;
  stockOnHandGrowthPct: number | null;
  inventoryValue: number;
  inventoryValueGrowthPct: number | null;
  lowStock: number;
  lowStockGrowthPct: number | null;
  outOfStock: number;
  outOfStockGrowthPct: number | null;
  inTransit: number;
  inTransitGrowthPct: number | null;
  reservedStock: number;
  reservedStockGrowthPct: number | null;
}

export interface InvMgmtSummary {
  kpis: InvMgmtKpis;
  chartSeries: {
    day: string;
    dateKey: string;
    historical: number | null;
    forecast: number | null;
    isToday: boolean;
  }[];
  forecastInsights: {
    predictedDemand7: number;
    predictedDemand14: number;
    predictedDemand30: number;
    predictedStockouts: number;
    suggestedReorderQty: number;
    past7Demand: number;
    demandGrowthPct: number;
    peakDemandLabel: string;
    peakDemandPct: number;
  };
  inventoryStatus: {
    totalSkus: number;
    segments: {
      key: string;
      label: string;
      count: number;
      pct: number;
      color?: string;
    }[];
  };
  warehouses: {
    name: string;
    code: string;
    skuCount: number;
    stockOnHand: number;
    capacityPct: number;
  }[];
  journey: {
    key: string;
    label: string;
    detail: string;
    status: "done" | "current" | "pending";
    icon: "check" | "truck" | "return";
  }[];
  insights: {
    id: string;
    tone: "success" | "info" | "warning" | "danger";
    title: string;
    detail: string;
  }[];
  selectedProduct: {
    id: string;
    sku: string;
    name: string;
    status: string;
    warehouse: string;
    warehouseCode?: string;
    binLocation: string;
    barcode: string;
    serialNo: string;
    batchCode: string;
    lastScanAt: string | null;
    imageEmoji: string;
    stockQty: number;
  } | null;
  recentMovements: {
    id: string;
    timeLabel: string;
    reference: string;
    activity: string;
    qty: number;
    userName: string;
    occurredAt?: string;
  }[];
  meta: {
    productsTotal: number;
    avgLeadTimeDays?: number;
    generatedAt?: string;
  };
}

export interface InvMgmtProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  warehouse: string;
  binLocation: string;
  barcode: string;
  serialNo: string;
  batchCode: string;
  stockQty: number;
  reservedQty: number;
  availableQty: number;
  inboundQty: number;
  inTransitQty: number;
  reorderPoint: number;
  unitCost: number;
  stockValue: number;
  daysLeft: number;
  leadTimeDays?: number;
  stockStatus: InvStockStatus;
  aiRecommendation: string;
  imageEmoji: string;
}

export interface InvMgmtProductsPage {
  data: InvMgmtProduct[];
  total: number;
  totalPages: number;
  page: number;
  filters: {
    warehouses: string[];
    categories: string[];
    statuses: string[];
    aiFilters?: string[];
  };
}
