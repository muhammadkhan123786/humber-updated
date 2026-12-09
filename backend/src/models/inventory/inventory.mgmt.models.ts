import { Document, Model, Schema, model } from "mongoose";

export type InvStockStatus =
  | "In Stock"
  | "Low Stock"
  | "Out of Stock"
  | "Overstock";
export type InvCategory =
  | "Mobility Scooters"
  | "Batteries"
  | "Parts"
  | "Accessories"
  | "Chargers"
  | "Covers";
export type InvJourneyStatus = "done" | "current" | "pending";
export type InvJourneyIcon = "check" | "truck" | "return";

export const INV_STOCK_STATUSES: InvStockStatus[] = [
  "In Stock",
  "Low Stock",
  "Out of Stock",
  "Overstock",
];
export const INV_CATEGORIES: InvCategory[] = [
  "Mobility Scooters",
  "Batteries",
  "Parts",
  "Accessories",
  "Chargers",
  "Covers",
];
export const INV_WAREHOUSES = [
  "Main Warehouse",
  "North Depot",
  "South Depot",
  "Service Center",
] as const;

export const INV_WAREHOUSE_CODES: Record<string, string> = {
  "Main Warehouse": "MW",
  "North Depot": "ND",
  "South Depot": "SD",
  "Service Center": "SC",
};

export interface IInvMgmtProduct extends Document {
  sku: string;
  name: string;
  category: InvCategory;
  warehouse: string;
  binLocation: string;
  barcode: string;
  serialNo: string;
  batchCode: string;
  stockQty: number;
  reservedQty: number;
  inboundQty: number;
  inTransitQty: number;
  damagedQty: number;
  quarantineQty: number;
  reorderPoint: number;
  unitCost: number;
  daysLeft: number;
  leadTimeDays: number;
  lastScanAt: Date | null;
  stockStatus: InvStockStatus;
  aiRecommendation: string;
  imageEmoji: string;
  isFeatured?: boolean;
  seedTag?: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IInvMgmtDemand extends Document {
  dateKey: string;
  dayOffset: number;
  historical: number | null;
  forecast: number | null;
  seedTag?: string;
  isDeleted: boolean;
}

export interface IInvMgmtWarehouse extends Document {
  name: string;
  code: string;
  skuCount: number;
  stockOnHand: number;
  capacityPct: number;
  seedTag?: string;
  isDeleted: boolean;
}

export interface IInvMgmtMovement extends Document {
  timeLabel: string;
  occurredAt: Date;
  reference: string;
  activity: string;
  qty: number;
  userName: string;
  seedTag?: string;
  isDeleted: boolean;
}

export interface IInvMgmtJourneyStep extends Document {
  key: string;
  label: string;
  detail: string;
  status: InvJourneyStatus;
  icon: InvJourneyIcon;
  sortOrder: number;
  seedTag?: string;
  isDeleted: boolean;
}

/** Prior-period KPI baselines for real growth % (updated by seed / jobs) */
export interface IInvMgmtKpiBaseline extends Document {
  totalSkus: number;
  stockOnHand: number;
  inventoryValue: number;
  lowStock: number;
  outOfStock: number;
  inTransit: number;
  reservedStock: number;
  avgLeadTimeDays: number;
  seedTag?: string;
  isDeleted: boolean;
}

const productSchema = new Schema<IInvMgmtProduct>(
  {
    sku: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: INV_CATEGORIES,
      required: true,
      index: true,
    },
    warehouse: { type: String, required: true, index: true },
    binLocation: { type: String, default: "" },
    barcode: { type: String, default: "", index: true },
    serialNo: { type: String, default: "" },
    batchCode: { type: String, default: "" },
    stockQty: { type: Number, default: 0 },
    reservedQty: { type: Number, default: 0 },
    inboundQty: { type: Number, default: 0 },
    inTransitQty: { type: Number, default: 0 },
    damagedQty: { type: Number, default: 0 },
    quarantineQty: { type: Number, default: 0 },
    reorderPoint: { type: Number, default: 10 },
    unitCost: { type: Number, default: 0 },
    daysLeft: { type: Number, default: 30 },
    leadTimeDays: { type: Number, default: 6 },
    lastScanAt: { type: Date, default: null },
    stockStatus: {
      type: String,
      enum: INV_STOCK_STATUSES,
      required: true,
      index: true,
    },
    aiRecommendation: { type: String, default: "Monitor" },
    imageEmoji: { type: String, default: "📦" },
    isFeatured: { type: Boolean, default: false },
    seedTag: { type: String },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const demandSchema = new Schema<IInvMgmtDemand>(
  {
    dateKey: { type: String, required: true, index: true },
    dayOffset: { type: Number, required: true },
    historical: { type: Number, default: null },
    forecast: { type: Number, default: null },
    seedTag: { type: String },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const warehouseSchema = new Schema<IInvMgmtWarehouse>(
  {
    name: { type: String, required: true, unique: true },
    code: { type: String, required: true },
    skuCount: { type: Number, default: 0 },
    stockOnHand: { type: Number, default: 0 },
    capacityPct: { type: Number, default: 0 },
    seedTag: { type: String },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const movementSchema = new Schema<IInvMgmtMovement>(
  {
    timeLabel: { type: String, required: true },
    occurredAt: { type: Date, required: true },
    reference: { type: String, required: true },
    activity: { type: String, required: true },
    qty: { type: Number, required: true },
    userName: { type: String, required: true },
    seedTag: { type: String },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const journeySchema = new Schema<IInvMgmtJourneyStep>(
  {
    key: { type: String, required: true, index: true },
    label: { type: String, required: true },
    detail: { type: String, default: "" },
    status: {
      type: String,
      enum: ["done", "current", "pending"],
      default: "done",
    },
    icon: {
      type: String,
      enum: ["check", "truck", "return"],
      default: "check",
    },
    sortOrder: { type: Number, default: 0 },
    seedTag: { type: String },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const kpiBaselineSchema = new Schema<IInvMgmtKpiBaseline>(
  {
    totalSkus: { type: Number, default: 0 },
    stockOnHand: { type: Number, default: 0 },
    inventoryValue: { type: Number, default: 0 },
    lowStock: { type: Number, default: 0 },
    outOfStock: { type: Number, default: 0 },
    inTransit: { type: Number, default: 0 },
    reservedStock: { type: Number, default: 0 },
    avgLeadTimeDays: { type: Number, default: 7 },
    seedTag: { type: String },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const InvMgmtProduct: Model<IInvMgmtProduct> = model<IInvMgmtProduct>(
  "InvMgmtProduct",
  productSchema,
);
export const InvMgmtDemand: Model<IInvMgmtDemand> = model<IInvMgmtDemand>(
  "InvMgmtDemand",
  demandSchema,
);
export const InvMgmtWarehouse: Model<IInvMgmtWarehouse> =
  model<IInvMgmtWarehouse>("InvMgmtWarehouse", warehouseSchema);
export const InvMgmtMovement: Model<IInvMgmtMovement> = model<IInvMgmtMovement>(
  "InvMgmtMovement",
  movementSchema,
);
export const InvMgmtJourneyStep: Model<IInvMgmtJourneyStep> =
  model<IInvMgmtJourneyStep>("InvMgmtJourneyStep", journeySchema);
export const InvMgmtKpiBaseline: Model<IInvMgmtKpiBaseline> =
  model<IInvMgmtKpiBaseline>("InvMgmtKpiBaseline", kpiBaselineSchema);
