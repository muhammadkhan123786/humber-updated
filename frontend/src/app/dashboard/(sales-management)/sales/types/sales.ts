export type OrderStatus =
  | "pending"
  | "processing"
  | "packed"
  | "shipped"
  | "delivered"
  | "returned"
  | "ready"
  | "cancelled";

export type OrderSource = "ebay" | "amazon" | "website" | "store";
export type PaymentStatus = "Paid" | "Pending" | "Failed" | "Refunded";
export type FulfillmentStatus =
  | "Pending"
  | "Processing"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Returned";

export interface Order {
  id: string;
  orderNumber: string;
  source: OrderSource;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    line1: string;
    line2?: string;
    city: string;
    postcode: string;
    country: string;
  };
  items: {
    name: string;
    quantity: number;
    price: number;
  }[];
  itemsCount?: number;
  totalAmount: number;
  orderDate: string;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  fulfillmentStatus?: FulfillmentStatus;
  driver?: string | null;
  trackingNumber?: string | null;
  aiRiskScore?: number;
  aiRiskLabel?: string;
}

export interface SalesSummary {
  kpis: {
    totalSales: number;
    totalSalesGrowthPct: number;
    ordersToday: number;
    ordersTodayGrowthPct: number;
    pendingOrders: number;
    pendingOrdersGrowthPct: number;
    readyToShip: number;
    readyToShipGrowthPct: number;
    returnedOrders: number;
    returnedOrdersGrowthPct: number;
    revenueForecast7: number;
    revenueForecast7GrowthPct: number;
    revenueForecast14: number;
    revenueForecast14GrowthPct: number;
  };
  chartSeries: {
    day: string;
    dateKey: string;
    historical: number | null;
    forecast: number | null;
    isToday: boolean;
  }[];
  insights: {
    expectedRevenue14: number;
    expectedRevenue14GrowthPct: number;
    topProduct: string | null;
    stockoutRisk: string | null;
    demandSpike: boolean;
  };
  channelPerformance: {
    source: OrderSource;
    label: string;
    orders: number;
    revenue: number;
    sharePct: number;
    growthPct: number;
    sparkline: number[];
  }[];
  inventoryAlerts: {
    id: string;
    name: string;
    sku: string;
    unitsLeft: number;
    leadDays: number;
    level: "Critical" | "Low";
  }[];
  recommendations: string[];
  meta: { ordersTotal: number; ordersLast7: number };
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
}

export interface CourierService {
  id: string;
  name: string;
  price: number;
  estimatedDays: string;
  trackingUrl?: string;
}

export interface ShippingLabelData {
  orderId: string;
  orderNumber: string;
  courierId: string;
  packageSize: string;
  weight: number;
  insurance: boolean;
  signatureRequired: boolean;
}
