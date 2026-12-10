export type RiderLiveStatus =
  | "Available"
  | "On Delivery"
  | "Returning"
  | "Break"
  | "Offline"
  | "Overdue";

export interface RiderMgmtKpis {
  totalRiders: number;
  totalRidersGrowthPct: number;
  activeNow: number;
  activeNowGrowthPct: number;
  ordersInTransit: number;
  ordersInTransitGrowthPct: number;
  deliveredToday: number;
  deliveredTodayGrowthPct: number;
  delayedDeliveries: number;
  delayedDeliveriesGrowthPct: number;
  deliverySuccessRate: number;
  deliverySuccessRateGrowthPct: number;
}

export interface RiderChartPoint {
  day: string;
  dateKey: string;
  historical: number | null;
  forecast: number | null;
  isToday: boolean;
}

export interface RiderOutcomeSegment {
  key: "onTime" | "delayRisk" | "failedRisk";
  label: string;
  count: number;
  pct: number;
}

export interface RiderTimingMetric {
  key: string;
  label: string;
  value: number;
  unit: string;
  deltaPct: number | null;
  goodWhenDown: boolean;
}

export interface RiderScheduleBlock {
  label: string;
  start: number;
  span: number;
  status: "Completed" | "In Progress" | "Upcoming" | "Break";
}

export interface RiderZoneDemand {
  zone: string;
  ordersToday: number;
  inTransit: number;
  delayed: number;
  riders: number;
  activeRiders: number;
  ordersPerRider: number;
  demandPct: number;
  level: "High" | "Medium" | "Low";
}

export interface RiderWorkloadRow {
  riderAutoId: string;
  name: string;
  zone: string;
  liveStatus: RiderLiveStatus;
  ordersToday: number;
  inTransit: number;
  workloadPct: number;
}

export interface RiderUrgentItem {
  id: string;
  severity: "critical" | "warning" | "info";
  title: string;
  detail: string;
}

export interface RiderHighRiskOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  riderAutoId: string;
  riderName: string;
  zone: string;
  status: string;
  etaMinutes: number;
  aiRiskLabel: string;
}

export interface RiderMgmtSummary {
  kpis: RiderMgmtKpis;
  chartSeries: RiderChartPoint[];
  insights: {
    expectedDeliveries7: number;
    expectedDeliveries7GrowthPct: number;
    peakDay: string | null;
    peakDayVolume: number;
    busiestZone: string | null;
  };
  outcomePrediction: {
    basis: string;
    total: number;
    segments: RiderOutcomeSegment[];
  };
  statusCounts: { status: RiderLiveStatus; count: number }[];
  timingSla: RiderTimingMetric[];
  schedule: {
    startHour: number;
    endHour: number;
    currentHour: number;
    riders: {
      riderAutoId: string;
      name: string;
      zone: string;
      liveStatus: RiderLiveStatus;
      blocks: RiderScheduleBlock[];
    }[];
  };
  zoneDemand: RiderZoneDemand[];
  riderWorkload: RiderWorkloadRow[];
  urgentAttention: RiderUrgentItem[];
  recommendations: string[];
  highRiskOrders: RiderHighRiskOrder[];
  /** Live / last-known GPS pins from rider device pings. */
  trackingPins?: {
    riderAutoId: string;
    name: string;
    zone: string;
    liveStatus: RiderLiveStatus;
    pinStatus: string;
    locationLabel: string;
    latitude: number;
    longitude: number;
    lastLocationAt?: string | Date;
    accuracyMeters?: number | null;
    isLive?: boolean;
    source?: string | null;
  }[];
  meta: { deliveriesTotal: number; deliveriesLast7: number; ridersTotal: number };
}

export interface RiderOpsRow {
  id: string;
  riderAutoId: string;
  name: string;
  phone: string;
  zone: string;
  liveStatus: RiderLiveStatus;
  ordersToday: number;
  inTransit: number;
  onTimePct: number;
  avgEtaMinutes: number;
  /** Hub/landmark from ops DB (not live GPS coordinates). */
  currentLocation: string;
  nextStopTime: string | null;
  aiRiskLabel: string;
  rating: number;
}

export interface RiderOpsPage {
  data: RiderOpsRow[];
  total: number;
  totalPages: number;
  page: number;
}
