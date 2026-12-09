import { Document, Model, Schema, Types, model } from "mongoose";

export type TechnicianMgmtJobStatus =
  | "Assigned"
  | "En Route"
  | "In Progress"
  | "Paused"
  | "Completed"
  | "Overdue";

export interface ITechnicianMgmtJob extends Document {
  technicianId: Types.ObjectId;
  jobCode: string;
  status: TechnicianMgmtJobStatus;
  specialization: string;
  zone: string;
  scheduledStart: Date;
  scheduledEnd: Date;
  durationMinutes: number;
  onTime: boolean;
  isActive: boolean;
  isDeleted: boolean;
  seedTag?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const technicianMgmtJobSchema = new Schema<ITechnicianMgmtJob>(
  {
    technicianId: {
      type: Schema.Types.ObjectId,
      ref: "Technicians",
      required: true,
      index: true,
    },
    jobCode: { type: String, required: true },
    status: {
      type: String,
      enum: [
        "Assigned",
        "En Route",
        "In Progress",
        "Paused",
        "Completed",
        "Overdue",
      ],
      required: true,
      index: true,
    },
    specialization: { type: String, required: true },
    zone: { type: String, required: true },
    scheduledStart: { type: Date, required: true, index: true },
    scheduledEnd: { type: Date, required: true },
    durationMinutes: { type: Number, required: true },
    onTime: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    seedTag: { type: String },
  },
  { timestamps: true },
);

export const TechnicianMgmtJob: Model<ITechnicianMgmtJob> =
  model<ITechnicianMgmtJob>("TechnicianMgmtJob", technicianMgmtJobSchema);
