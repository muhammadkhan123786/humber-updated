import { Document, Model, Schema, model } from "mongoose";

export type RiderMgmtZone = "North" | "Central" | "East" | "West" | "South";
export type RiderMgmtDeliveryStatus =
  | "InTransit"
  | "Delivered"
  | "Delayed"
  | "Cancelled"
  | "NotDelivered";
export type RiderMgmtLiveStatus =
  | "Available"
  | "On Delivery"
  | "Returning"
  | "Break"
  | "Offline"
  | "Overdue";
export type RiderMgmtBlockStatus =
  | "Completed"
  | "In Progress"
  | "Upcoming"
  | "Break";

export const RIDER_MGMT_ZONES: RiderMgmtZone[] = [
  "North",
  "Central",
  "East",
  "West",
  "South",
];
export const RIDER_MGMT_DELIVERY_STATUSES: RiderMgmtDeliveryStatus[] = [
  "InTransit",
  "Delivered",
  "Delayed",
  "Cancelled",
  "NotDelivered",
];
export const RIDER_MGMT_LIVE_STATUSES: RiderMgmtLiveStatus[] = [
  "Available",
  "On Delivery",
  "Returning",
  "Break",
  "Offline",
  "Overdue",
];

/* ---------------------------- Deliveries ---------------------------- */

export interface IRiderMgmtDelivery extends Document {
  orderNumber: string;
  orderDate: Date;
  riderAutoId: string;
  riderName: string;
  customerName: string;
  zone: RiderMgmtZone;
  status: RiderMgmtDeliveryStatus;
  etaMinutes: number;
  aiRiskLabel: string;
  seedTag?: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const riderMgmtDeliverySchema = new Schema<IRiderMgmtDelivery>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    orderDate: { type: Date, required: true, index: true },
    riderAutoId: { type: String, required: true, index: true },
    riderName: { type: String, required: true },
    customerName: { type: String, required: true },
    zone: {
      type: String,
      enum: RIDER_MGMT_ZONES,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: RIDER_MGMT_DELIVERY_STATUSES,
      required: true,
      index: true,
    },
    etaMinutes: { type: Number, default: 0 },
    aiRiskLabel: { type: String, default: "Low" },
    seedTag: { type: String },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const RiderMgmtDelivery: Model<IRiderMgmtDelivery> =
  model<IRiderMgmtDelivery>("RiderMgmtDelivery", riderMgmtDeliverySchema);

/* ------------------------------- Ops ------------------------------- */

export interface IRiderMgmtScheduleBlock {
  label: string;
  start: number; // hour of day, e.g. 9.5 = 09:30
  span: number; // duration in hours
  status: RiderMgmtBlockStatus;
}

export interface IRiderMgmtOps extends Document {
  riderAutoId: string;
  riderName: string;
  phone: string;
  zone: RiderMgmtZone;
  liveStatus: RiderMgmtLiveStatus;
  ordersToday: number;
  inTransit: number;
  onTimePct: number;
  avgEtaMinutes: number;
  /** Hub / landmark label from ops data (text fallback). */
  currentLocation?: string | null;
  /** Live GPS from logged-in rider/driver device (HR SaaS-style ping). */
  lastLatitude?: number | null;
  lastLongitude?: number | null;
  lastAccuracyMeters?: number | null;
  lastLocationAt?: Date | null;
  lastLocationSource?: "WEB" | "PWA" | "MOBILE" | null;
  nextStopTime?: string | null;
  aiRiskLabel: string;
  rating: number;
  scheduleBlocks: IRiderMgmtScheduleBlock[];
  seedTag?: string;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const scheduleBlockSchema = new Schema<IRiderMgmtScheduleBlock>(
  {
    label: { type: String, required: true },
    start: { type: Number, required: true },
    span: { type: Number, required: true },
    status: {
      type: String,
      enum: ["Completed", "In Progress", "Upcoming", "Break"],
      required: true,
    },
  },
  { _id: false },
);

const riderMgmtOpsSchema = new Schema<IRiderMgmtOps>(
  {
    riderAutoId: { type: String, required: true, unique: true, index: true },
    riderName: { type: String, required: true },
    phone: { type: String, required: true },
    zone: {
      type: String,
      enum: RIDER_MGMT_ZONES,
      required: true,
      index: true,
    },
    liveStatus: {
      type: String,
      enum: RIDER_MGMT_LIVE_STATUSES,
      required: true,
      index: true,
    },
    ordersToday: { type: Number, default: 0 },
    inTransit: { type: Number, default: 0 },
    onTimePct: { type: Number, default: 0 },
    avgEtaMinutes: { type: Number, default: 0 },
    currentLocation: { type: String, default: null },
    lastLatitude: { type: Number, default: null },
    lastLongitude: { type: Number, default: null },
    lastAccuracyMeters: { type: Number, default: null },
    lastLocationAt: { type: Date, default: null, index: true },
    lastLocationSource: {
      type: String,
      enum: ["WEB", "PWA", "MOBILE"],
      default: undefined,
    },
    nextStopTime: { type: String, default: null },
    aiRiskLabel: { type: String, default: "Low" },
    rating: { type: Number, default: 0 },
    scheduleBlocks: { type: [scheduleBlockSchema], default: [] },
    seedTag: { type: String },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const RiderMgmtOps: Model<IRiderMgmtOps> = model<IRiderMgmtOps>(
  "RiderMgmtOps",
  riderMgmtOpsSchema,
);
