import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { DriverModel } from "../../models/driver/driver.models";
import { RiderMgmtOps } from "../../models/rider/rider.mgmt.delivery.models";

const MIN_INTERVAL_MS = 25_000;
const STALE_MS = 10 * 60_000;

function digitsOnly(value: string | undefined | null) {
  return String(value || "").replace(/\D+/g, "");
}

function asNumber(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

async function resolveOpsForRequest(
  req: AuthRequest,
  riderAutoId?: string,
) {
  const role = req.role;
  const userId = req.user?.id as string | undefined;

  if (role === "Admin" && riderAutoId) {
    const ops = await RiderMgmtOps.findOne({
      riderAutoId: String(riderAutoId).trim(),
      isDeleted: false,
    });
    return ops;
  }

  if (role === "Driver" && userId) {
    const driver = await DriverModel.findOne({
      accountId: userId,
      isDeleted: false,
    }).lean();
    if (!driver) return null;

    const phone = digitsOnly(driver.contactDetails?.phoneNumber);
    if (!phone) return null;

    const all = await RiderMgmtOps.find({ isDeleted: false }).lean();
    const match = all.find((o) => digitsOnly(o.phone) === phone);
    if (!match) return null;

    return RiderMgmtOps.findById(match._id);
  }

  // Admin without riderAutoId: no self-binding
  return null;
}

export const getMyRiderLocationStatus = async (
  req: AuthRequest,
  res: Response,
) => {
  try {
    const riderAutoId =
      typeof req.query.riderAutoId === "string"
        ? req.query.riderAutoId
        : undefined;
    const ops = await resolveOpsForRequest(req, riderAutoId);

    if (!ops) {
      return res.json({
        trackingAllowed: false,
        reason:
          req.role === "Driver"
            ? "No rider ops profile matched your driver phone"
            : "Pass riderAutoId (Admin) or log in as Driver",
        minIntervalSeconds: Math.ceil(MIN_INTERVAL_MS / 1000),
        staleAfterSeconds: Math.ceil(STALE_MS / 1000),
      });
    }

    const lastAt = ops.lastLocationAt
      ? new Date(ops.lastLocationAt).getTime()
      : 0;
    const isLive = lastAt > 0 && Date.now() - lastAt < STALE_MS;

    return res.json({
      trackingAllowed: true,
      riderAutoId: ops.riderAutoId,
      riderName: ops.riderName,
      liveStatus: ops.liveStatus,
      lastLatitude: ops.lastLatitude ?? null,
      lastLongitude: ops.lastLongitude ?? null,
      lastLocationAt: ops.lastLocationAt ?? null,
      isLive,
      minIntervalSeconds: Math.ceil(MIN_INTERVAL_MS / 1000),
      staleAfterSeconds: Math.ceil(STALE_MS / 1000),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Location status failed" });
  }
};

export const postMyRiderLocation = async (req: AuthRequest, res: Response) => {
  try {
    const latitude = asNumber(req.body?.latitude);
    const longitude = asNumber(req.body?.longitude);
    const accuracyMeters = asNumber(req.body?.accuracyMeters);
    const riderAutoId =
      typeof req.body?.riderAutoId === "string"
        ? req.body.riderAutoId
        : undefined;
    const sourceRaw = String(req.body?.source || "WEB").toUpperCase();
    const source =
      sourceRaw === "PWA" || sourceRaw === "MOBILE" ? sourceRaw : "WEB";

    if (
      latitude == null ||
      longitude == null ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({ message: "Valid latitude/longitude required" });
    }

    const ops = await resolveOpsForRequest(req, riderAutoId);
    if (!ops) {
      return res.status(404).json({
        message:
          req.role === "Driver"
            ? "No rider ops profile matched your driver phone — link phone on Rider Management"
            : "Rider not found — pass riderAutoId",
      });
    }

    const lastAt = ops.lastLocationAt
      ? new Date(ops.lastLocationAt).getTime()
      : 0;
    if (lastAt && Date.now() - lastAt < MIN_INTERVAL_MS) {
      return res.json({
        success: true,
        throttled: true,
        riderAutoId: ops.riderAutoId,
        lastLocationAt: ops.lastLocationAt,
      });
    }

    ops.lastLatitude = latitude;
    ops.lastLongitude = longitude;
    ops.lastAccuracyMeters = accuracyMeters;
    ops.lastLocationAt = new Date();
    ops.lastLocationSource = source as "WEB" | "PWA" | "MOBILE";
    // Keep a readable label for table column
    ops.currentLocation = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
    await ops.save();

    return res.json({
      success: true,
      throttled: false,
      riderAutoId: ops.riderAutoId,
      lastLatitude: ops.lastLatitude,
      lastLongitude: ops.lastLongitude,
      lastLocationAt: ops.lastLocationAt,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Location ping failed" });
  }
};
