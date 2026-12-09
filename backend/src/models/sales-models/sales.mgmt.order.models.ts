import { Document, Model, Schema, model } from "mongoose";

export type SalesSource = "ebay" | "amazon" | "website" | "store";
export type PaymentStatus = "Paid" | "Pending" | "Failed" | "Refunded";
export type FulfillmentStatus =
  | "Pending"
  | "Processing"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Returned";

export interface ISalesMgmtOrderItem {
  name: string;
  quantity: number;
  price: number;
}

export interface ISalesMgmtOrder extends Document {
  orderNumber: string;
  orderDate: Date;
  source: SalesSource;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  postcode: string;
  country: string;
  items: ISalesMgmtOrderItem[];
  itemsCount: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  driverName?: string;
  trackingNumber?: string;
  aiRiskScore: number;
  aiRiskLabel: string;
  seedTag?: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const itemSchema = new Schema<ISalesMgmtOrderItem>(
  {
    name: { type: String, required: true },
    quantity: { type: Number, required: true },
    price: { type: Number, required: true },
  },
  { _id: false },
);

const salesMgmtOrderSchema = new Schema<ISalesMgmtOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    orderDate: { type: Date, required: true, index: true },
    source: {
      type: String,
      enum: ["ebay", "amazon", "website", "store"],
      required: true,
      index: true,
    },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    customerPhone: { type: String, required: true },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String },
    city: { type: String, required: true },
    postcode: { type: String, required: true },
    country: { type: String, default: "United Kingdom" },
    items: { type: [itemSchema], default: [] },
    itemsCount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ["Paid", "Pending", "Failed", "Refunded"],
      required: true,
      index: true,
    },
    fulfillmentStatus: {
      type: String,
      enum: [
        "Pending",
        "Processing",
        "Packed",
        "Shipped",
        "Delivered",
        "Returned",
      ],
      required: true,
      index: true,
    },
    driverName: { type: String },
    trackingNumber: { type: String },
    aiRiskScore: { type: Number, default: 0 },
    aiRiskLabel: { type: String, default: "Low" },
    seedTag: { type: String },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const SalesMgmtOrder: Model<ISalesMgmtOrder> = model<ISalesMgmtOrder>(
  "SalesMgmtOrder",
  salesMgmtOrderSchema,
);

export interface ISalesInventoryAlert extends Document {
  name: string;
  sku: string;
  unitsLeft: number;
  leadDays: number;
  seedTag?: string;
  isActive: boolean;
  isDeleted: boolean;
}

const salesInventoryAlertSchema = new Schema<ISalesInventoryAlert>(
  {
    name: { type: String, required: true },
    sku: { type: String, required: true },
    unitsLeft: { type: Number, required: true },
    leadDays: { type: Number, default: 3 },
    seedTag: { type: String },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const SalesInventoryAlert: Model<ISalesInventoryAlert> =
  model<ISalesInventoryAlert>("SalesInventoryAlert", salesInventoryAlertSchema);
