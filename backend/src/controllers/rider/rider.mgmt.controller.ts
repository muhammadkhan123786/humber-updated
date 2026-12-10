import { Request, Response } from "express";
import {
  RIDER_MGMT_LIVE_STATUSES,
  RIDER_MGMT_ZONES,
  RiderMgmtDelivery,
  RiderMgmtOps,
} from "../../models/rider/rider.mgmt.delivery.models";
import { Riders } from "../../models/rider/rider.models";
import { SalesMgmtOrder } from "../../models/sales-models/sales.mgmt.order.models";

const percentage = (current: number, last: number) => {
  if (last === 0) return current === 0 ? 0 : 100;
  return Math.round(((current - last) / last) * 1000) / 10;
};

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

const FINISHED_STATUSES = ["Delivered", "Delayed", "Cancelled", "NotDelivered"];

/** Fallback hub labels when ops.currentLocation is empty (not live GPS). */
const ZONE_HUBS: Record<string, string[]> = {
  North: ["North Gate Plaza", "Northfield Road, Block A", "North Zone Hub"],
  Central: ["Central Ave, Block C", "Central Market Square", "Central Depot"],
  East: ["East Zone Hub", "East Bridge Road", "Eastgate Retail Park"],
  West: ["West Zone Hub", "Westfield Crossing", "West Park Lane"],
  South: ["South Zone Hub", "Southbank Walk", "South Quay Depot"],
};

function locationFor(o: any) {
  if (o.currentLocation) return o.currentLocation;
  const list = ZONE_HUBS[o.zone] || ZONE_HUBS.Central;
  let hash = 0;
  const key = String(o.riderAutoId || "");
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return list[hash % list.length];
}

const GPS_STALE_MS = 10 * 60_000;

function mapPinStatus(o: any): string {
  const risk = String(o.aiRiskLabel || "Low").toLowerCase();
  if (risk.includes("route") || risk.includes("deviat")) return "Route Deviation";
  if (risk.includes("delay") || o.liveStatus === "Overdue") return "Delay Risk";
  if (o.liveStatus === "Returning") return "Returning";
  return "On Delivery";
}

function mapRider(o: any) {
  return {
    id: String(o._id),
    riderAutoId: o.riderAutoId,
    name: o.riderName,
    phone: o.phone,
    zone: o.zone,
    liveStatus: o.liveStatus,
    ordersToday: o.ordersToday ?? 0,
    inTransit: o.inTransit ?? 0,
    onTimePct: o.onTimePct ?? 0,
    avgEtaMinutes: o.avgEtaMinutes ?? 0,
    currentLocation: locationFor(o),
    nextStopTime: o.nextStopTime || null,
    aiRiskLabel: o.aiRiskLabel || "Low",
    rating: o.rating ?? 0,
  };
}

function normalizeLiveStatus(input: string): string | null {
  const key = String(input || "")
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
  return (
    RIDER_MGMT_LIVE_STATUSES.find(
      (s) => s.toLowerCase().replace(/[\s_-]+/g, "") === key,
    ) || null
  );
}

function mapRiderStatusToLive(status: string | undefined): string {
  const s = String(status || "").toUpperCase();
  if (s === "ACTIVE" || s === "APPROVED") return "Available";
  if (s === "PENDING") return "Break";
  if (s === "IN-ACTIVE" || s === "TERMINATED" || s === "REJECTED")
    return "Offline";
  return "Available";
}

function zoneFromRider(r: any): string {
  const city =
    r?.zones?.[0]?.cityName ||
    r?.addressId?.cityId?.cityName ||
    r?.addressId?.cityId?.name ||
    "";
  const key = String(city).toLowerCase();
  if (key.includes("north")) return "North";
  if (key.includes("south")) return "South";
  if (key.includes("east")) return "East";
  if (key.includes("west")) return "West";
  return "Central";
}

/** Prefer ops collection; if empty, build from live Riders (+ GPS fields if present). */
async function loadRiderOpsRows(): Promise<any[]> {
  const ops = await RiderMgmtOps.find({ isDeleted: false })
    .sort({ riderAutoId: 1 })
    .lean();
  if (ops.length) return ops;

  const riders = await Riders.find({ isDeleted: false })
    .populate("personId", "firstName lastName")
    .populate({
      path: "addressId",
      populate: [{ path: "cityId", select: "cityName name" }],
    })
    .populate({ path: "zones", select: "cityName name" })
    .lean();

  return riders.map((r: any) => {
    const person = r.personId || {};
    const name =
      [person.firstName, person.lastName].filter(Boolean).join(" ").trim() ||
      r.riderAutoId ||
      "Rider";
    return {
      _id: r._id,
      riderAutoId: r.riderAutoId || String(r._id).slice(-8),
      riderName: name,
      phone: r.phoneNumber || "",
      zone: zoneFromRider(r),
      liveStatus: mapRiderStatusToLive(r.riderStatus),
      ordersToday: 0,
      inTransit: 0,
      onTimePct: 0,
      avgEtaMinutes: 0,
      currentLocation: null,
      lastLatitude: r.lastLatitude ?? null,
      lastLongitude: r.lastLongitude ?? null,
      lastAccuracyMeters: r.lastAccuracyMeters ?? null,
      lastLocationAt: r.lastLocationAt ?? null,
      lastLocationSource: r.lastLocationSource ?? null,
      nextStopTime: null,
      aiRiskLabel: "Low",
      rating: Number(r.rating || 0),
      scheduleBlocks: [],
      createdAt: r.createdAt,
      isActive: r.riderStatus === "ACTIVE" || r.riderStatus === "APPROVED",
      isDeleted: false,
    };
  });
}

/** Prefer delivery collection; if empty, map sales orders that have a driver. */
async function loadDeliveryRows(): Promise<any[]> {
  const deliveries = await RiderMgmtDelivery.find({ isDeleted: false }).lean();
  if (deliveries.length) return deliveries;

  const orders = await SalesMgmtOrder.find({
    isDeleted: false,
    driverName: { $exists: true, $nin: [null, ""] },
  }).lean();

  return orders.map((o: any) => ({
    _id: o._id,
    orderNumber: o.orderNumber,
    orderDate: o.orderDate,
    customerName: o.customerName,
    riderAutoId: "",
    riderName: o.driverName,
    zone: "Central",
    status:
      o.fulfillmentStatus === "Delivered"
        ? "Delivered"
        : o.fulfillmentStatus === "Shipped"
          ? "InTransit"
          : o.fulfillmentStatus === "Returned"
            ? "NotDelivered"
            : "Assigned",
    etaMinutes: 30,
    aiRiskLabel: o.aiRiskLabel || "Low",
    isDeleted: false,
  }));
}

export const getRiderManagementSummary = async (
  _req: Request,
  res: Response,
) => {
  try {
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = addDays(todayStart, 1);
    const yesterdayStart = addDays(todayStart, -1);
    const last7Start = addDays(todayStart, -6);
    const prev7Start = addDays(todayStart, -13);
    const prev7End = last7Start;
    const next7End = addDays(todayStart, 8); // tomorrow .. +7
    const tomorrowStart = todayEnd;

    const [deliveries, ops] = await Promise.all([
      loadDeliveryRows(),
      loadRiderOpsRows(),
    ]);

    const inRange = (d: Date, start: Date, end: Date) => d >= start && d < end;
    const dateOf = (x: any) => new Date(x.orderDate);

    const today = deliveries.filter((d) =>
      inRange(dateOf(d), todayStart, todayEnd),
    );
    const yesterday = deliveries.filter((d) =>
      inRange(dateOf(d), yesterdayStart, todayStart),
    );
    const last7 = deliveries.filter((d) =>
      inRange(dateOf(d), last7Start, todayEnd),
    );
    const prev7 = deliveries.filter((d) =>
      inRange(dateOf(d), prev7Start, prev7End),
    );
    const future7 = deliveries.filter((d) =>
      inRange(dateOf(d), tomorrowStart, next7End),
    );

    const countStatus = (list: any[], status: string) =>
      list.filter((d) => d.status === status).length;

    /* ------------------------------ KPIs ------------------------------ */
    const totalRiders = ops.length;
    const totalRidersLastWeek = ops.filter(
      (o: any) => o.createdAt && new Date(o.createdAt) < last7Start,
    ).length;

    const activeNow = ops.filter(
      (o) => o.liveStatus !== "Offline" && o.liveStatus !== "Break",
    ).length;
    const activeYesterday = new Set(yesterday.map((d) => d.riderAutoId)).size;

    const inTransitNow = countStatus(today, "InTransit");
    // Dispatch volume vs yesterday as baseline for pipeline movement
    const ordersTodayCount = today.length;
    const ordersYesterdayCount = yesterday.length;

    const deliveredToday = countStatus(today, "Delivered");
    const deliveredYesterday = countStatus(yesterday, "Delivered");

    const delayedToday = countStatus(today, "Delayed");
    const delayedYesterday = countStatus(yesterday, "Delayed");

    const finished = (list: any[]) =>
      list.filter((d) => FINISHED_STATUSES.includes(d.status));
    const successRate = (list: any[]) => {
      const f = finished(list);
      if (!f.length) return 0;
      return round1((countStatus(f, "Delivered") / f.length) * 100);
    };
    const successRate7 = successRate(last7);
    const successRatePrev7 = successRate(prev7);

    /* --------------------------- Chart series --------------------------- */
    const chartSeries: any[] = [];
    for (let i = -14; i <= 7; i++) {
      const day = addDays(todayStart, i);
      const dayEnd = addDays(day, 1);
      const count = deliveries.filter((d) =>
        inRange(dateOf(d), day, dayEnd),
      ).length;
      const label = `${day.getDate()} ${day.toLocaleString("en-GB", { month: "short" })}`;
      const dateKey = day.toISOString().slice(0, 10);
      if (i < 0) {
        chartSeries.push({
          day: label,
          dateKey,
          historical: count,
          forecast: null,
          isToday: false,
        });
      } else if (i === 0) {
        chartSeries.push({
          day: label,
          dateKey,
          historical: count,
          forecast: count,
          isToday: true,
        });
      } else {
        chartSeries.push({
          day: label,
          dateKey,
          historical: null,
          forecast: count,
          isToday: false,
        });
      }
    }

    const forecastDays = chartSeries.filter(
      (p) => p.forecast !== null && !p.isToday,
    );
    const peakDay = forecastDays.length
      ? forecastDays.reduce((a, b) => (b.forecast > a.forecast ? b : a))
      : null;

    /* ---------------------- Delivery outcome (donut) --------------------- */
    const riskBase = future7.length ? future7 : last7;
    let onTimeCount = 0;
    let delayRiskCount = 0;
    let failRiskCount = 0;
    if (future7.length) {
      riskBase.forEach((d) => {
        const label = String(d.aiRiskLabel || "Low").toLowerCase();
        if (label === "low") onTimeCount += 1;
        else if (label.includes("delay")) delayRiskCount += 1;
        else failRiskCount += 1;
      });
    } else {
      riskBase.forEach((d) => {
        if (d.status === "Delivered") onTimeCount += 1;
        else if (d.status === "Delayed") delayRiskCount += 1;
        else if (d.status === "Cancelled" || d.status === "NotDelivered")
          failRiskCount += 1;
      });
    }
    const outcomeTotal = onTimeCount + delayRiskCount + failRiskCount;
    const pctOf = (n: number) =>
      outcomeTotal ? round1((n / outcomeTotal) * 100) : 0;
    const outcomePrediction = {
      basis: future7.length ? "forecast-next-7-days" : "last-7-days",
      total: outcomeTotal,
      segments: [
        { key: "onTime", label: "On-Time Delivery", count: onTimeCount, pct: pctOf(onTimeCount) },
        { key: "delayRisk", label: "Delay Risk", count: delayRiskCount, pct: pctOf(delayRiskCount) },
        { key: "failedRisk", label: "Failed / Cancel Risk", count: failRiskCount, pct: pctOf(failRiskCount) },
      ],
    };

    /* ----------------------------- Status grid ---------------------------- */
    const statusCounts = RIDER_MGMT_LIVE_STATUSES.map((status) => ({
      status,
      count: ops.filter((o) => o.liveStatus === status).length,
    }));

    /* ---------------------------- Timing & SLA ---------------------------- */
    const avg = (arr: number[]) =>
      arr.length ? round1(arr.reduce((s, n) => s + n, 0) / arr.length) : 0;

    const deliveredLast7 = last7.filter((d) => d.status === "Delivered");
    const deliveredPrev7 = prev7.filter((d) => d.status === "Delivered");
    const avgDeliveryTime = avg(deliveredLast7.map((d) => d.etaMinutes || 0));
    const avgDeliveryTimePrev = avg(deliveredPrev7.map((d) => d.etaMinutes || 0));

    const onTimeRate = (list: any[]) => {
      const d = countStatus(list, "Delivered");
      const l = countStatus(list, "Delayed");
      return d + l ? round1((d / (d + l)) * 100) : 0;
    };
    const slaBreaches7 = countStatus(last7, "Delayed");
    const slaBreachesPrev7 = countStatus(prev7, "Delayed");

    const activeOps = ops.filter(
      (o) => o.liveStatus !== "Offline" && o.liveStatus !== "Break",
    );
    const avgEtaNow = avg(activeOps.map((o) => o.avgEtaMinutes || 0));
    const avgRating = avg(ops.map((o) => o.rating || 0));

    const timingSla = [
      {
        key: "avgDeliveryTime",
        label: "Avg Delivery Time",
        value: avgDeliveryTime,
        unit: "min",
        deltaPct: percentage(avgDeliveryTime, avgDeliveryTimePrev),
        goodWhenDown: true,
      },
      {
        key: "etaAccuracy",
        label: "ETA Accuracy",
        value: onTimeRate(last7),
        unit: "%",
        deltaPct: percentage(onTimeRate(last7), onTimeRate(prev7)),
        goodWhenDown: false,
      },
      {
        key: "slaBreaches",
        label: "SLA Breaches (7 days)",
        value: slaBreaches7,
        unit: "",
        deltaPct: percentage(slaBreaches7, slaBreachesPrev7),
        goodWhenDown: true,
      },
      {
        key: "avgEtaNow",
        label: "Avg Live ETA",
        value: avgEtaNow,
        unit: "min",
        deltaPct: null,
        goodWhenDown: true,
      },
      {
        key: "avgRating",
        label: "Avg Rider Rating",
        value: avgRating,
        unit: "/ 5",
        deltaPct: null,
        goodWhenDown: false,
      },
    ];

    /* ------------------------------ Schedule ------------------------------ */
    const scheduleRiders = [...ops]
      .filter((o) => (o.scheduleBlocks || []).length > 0)
      .sort((a, b) => {
        const aOff = a.liveStatus === "Offline" ? 1 : 0;
        const bOff = b.liveStatus === "Offline" ? 1 : 0;
        if (aOff !== bOff) return aOff - bOff;
        return (b.ordersToday || 0) - (a.ordersToday || 0);
      })
      .slice(0, 6);

    const allBlocks = scheduleRiders.flatMap((o) => o.scheduleBlocks || []);
    const startHour = allBlocks.length
      ? Math.floor(Math.min(...allBlocks.map((b) => b.start)))
      : 8;
    const endHour = allBlocks.length
      ? Math.ceil(Math.max(...allBlocks.map((b) => b.start + b.span)))
      : 20;

    const schedule = {
      startHour,
      endHour,
      currentHour: round1(now.getHours() + now.getMinutes() / 60),
      riders: scheduleRiders.map((o) => ({
        riderAutoId: o.riderAutoId,
        name: o.riderName,
        zone: o.zone,
        liveStatus: o.liveStatus,
        blocks: o.scheduleBlocks,
      })),
    };

    /* ----------------------- Zone demand / workload ----------------------- */
    const zoneRaw = RIDER_MGMT_ZONES.map((zone) => {
      const zoneToday = today.filter((d) => d.zone === zone);
      const zoneOps = ops.filter((o) => o.zone === zone);
      const zoneActive = zoneOps.filter(
        (o) => o.liveStatus !== "Offline" && o.liveStatus !== "Break",
      );
      return {
        zone,
        ordersToday: zoneToday.length,
        inTransit: countStatus(zoneToday, "InTransit"),
        delayed: countStatus(zoneToday, "Delayed"),
        riders: zoneOps.length,
        activeRiders: zoneActive.length,
        ordersPerRider: zoneActive.length
          ? round1(zoneToday.length / zoneActive.length)
          : zoneToday.length,
      };
    });
    const maxZoneOrders = Math.max(1, ...zoneRaw.map((z) => z.ordersToday));
    const zoneDemand = zoneRaw.map((z) => {
      const demandPct = Math.round((z.ordersToday / maxZoneOrders) * 100);
      return {
        ...z,
        demandPct,
        level: demandPct >= 75 ? "High" : demandPct >= 45 ? "Medium" : "Low",
      };
    });

    const workloadSorted = [...ops]
      .sort(
        (a, b) =>
          (b.ordersToday || 0) + (b.inTransit || 0) -
          ((a.ordersToday || 0) + (a.inTransit || 0)),
      )
      .slice(0, 8);
    const maxLoad = Math.max(1, ...workloadSorted.map((o) => o.ordersToday || 0));
    const riderWorkload = workloadSorted.map((o) => ({
      riderAutoId: o.riderAutoId,
      name: o.riderName,
      zone: o.zone,
      liveStatus: o.liveStatus,
      ordersToday: o.ordersToday || 0,
      inTransit: o.inTransit || 0,
      workloadPct: Math.round(((o.ordersToday || 0) / maxLoad) * 100),
    }));

    /* ---------------------------- Side panels ---------------------------- */
    const overdueRiders = ops.filter((o) => o.liveStatus === "Overdue");
    const riskyOrders = deliveries
      .filter(
        (d) =>
          dateOf(d) < todayEnd &&
          dateOf(d) >= todayStart &&
          (d.status === "InTransit" || d.status === "Delayed") &&
          String(d.aiRiskLabel || "Low").toLowerCase() !== "low",
      )
      .sort((a, b) => (b.etaMinutes || 0) - (a.etaMinutes || 0));

    const highRiskOrders = riskyOrders.slice(0, 6).map((d) => ({
      id: String(d._id),
      orderNumber: d.orderNumber,
      customerName: d.customerName,
      riderAutoId: d.riderAutoId,
      riderName: d.riderName,
      zone: d.zone,
      status: d.status,
      etaMinutes: d.etaMinutes,
      aiRiskLabel: d.aiRiskLabel,
    }));

    /* Tracking pins: real GPS from rider/device pings (latest known location). */
    const trackingPins = ops
      .filter(
        (o) =>
          typeof o.lastLatitude === "number" &&
          typeof o.lastLongitude === "number" &&
          Number.isFinite(o.lastLatitude) &&
          Number.isFinite(o.lastLongitude) &&
          o.lastLocationAt,
      )
      .map((o) => {
        const lastAt = new Date(o.lastLocationAt as Date).getTime();
        const ageMs = Date.now() - lastAt;
        const isLive = ageMs >= 0 && ageMs < GPS_STALE_MS;
        return {
          riderAutoId: o.riderAutoId,
          name: o.riderName,
          zone: o.zone,
          liveStatus: o.liveStatus,
          pinStatus: mapPinStatus(o),
          locationLabel: locationFor(o),
          latitude: o.lastLatitude as number,
          longitude: o.lastLongitude as number,
          lastLocationAt: o.lastLocationAt,
          accuracyMeters: o.lastAccuracyMeters ?? null,
          isLive,
          source: o.lastLocationSource ?? null,
        };
      })
      .sort((a, b) => {
        if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
        return (
          new Date(b.lastLocationAt as Date).getTime() -
          new Date(a.lastLocationAt as Date).getTime()
        );
      });

    const urgentAttention: Array<{
      id: string;
      severity: "critical" | "warning" | "info";
      title: string;
      detail: string;
    }> = [];

    overdueRiders.slice(0, 3).forEach((o) => {
      urgentAttention.push({
        id: `overdue-${o.riderAutoId}`,
        severity: "critical",
        title: `${o.riderName} is overdue`,
        detail: `${o.riderAutoId} · ${o.zone} Zone · ${o.inTransit || 0} in transit`,
      });
    });
    if (delayedToday > 0) {
      urgentAttention.push({
        id: "delayed-today",
        severity: "warning",
        title: `${delayedToday} delayed deliver${delayedToday === 1 ? "y" : "ies"} today`,
        detail: "Customers may need proactive delay notifications",
      });
    }
    const stuck = ops.filter(
      (o) =>
        (o.liveStatus === "Offline" || o.liveStatus === "Break") &&
        (o.inTransit || 0) > 0,
    );
    stuck.slice(0, 2).forEach((o) => {
      urgentAttention.push({
        id: `stuck-${o.riderAutoId}`,
        severity: "warning",
        title: `${o.riderName} is ${o.liveStatus.toLowerCase()} with open orders`,
        detail: `${o.inTransit} order${o.inTransit === 1 ? "" : "s"} still in transit`,
      });
    });
    const uncovered = zoneDemand.find(
      (z) => z.activeRiders === 0 && z.ordersToday > 0,
    );
    if (uncovered) {
      urgentAttention.push({
        id: `uncovered-${uncovered.zone}`,
        severity: "critical",
        title: `No active riders in ${uncovered.zone} Zone`,
        detail: `${uncovered.ordersToday} orders scheduled today`,
      });
    }

    const recommendations: string[] = [];
    const topZone = [...zoneDemand].sort((a, b) => b.ordersToday - a.ordersToday)[0];
    const availableRiders = ops.filter((o) => o.liveStatus === "Available");
    if (overdueRiders.length) {
      const target = availableRiders.find((a) => a.zone === overdueRiders[0].zone) || availableRiders[0];
      recommendations.push(
        target
          ? `Reassign orders from ${overdueRiders[0].riderName} to ${target.riderName} (${target.zone} Zone)`
          : `Contact ${overdueRiders[0].riderName} and confirm delivery status`,
      );
    }
    if (topZone && topZone.ordersToday > 0) {
      const spare = availableRiders.find((a) => a.zone !== topZone.zone);
      recommendations.push(
        spare && topZone.level === "High"
          ? `Move ${spare.riderName} to ${topZone.zone} Zone (highest demand today)`
          : `Monitor ${topZone.zone} Zone — highest demand today (${topZone.ordersToday} orders)`,
      );
    }
    if (riskyOrders.length) {
      recommendations.push(
        `Review ${riskyOrders.length} high-risk order${riskyOrders.length === 1 ? "" : "s"} before dispatch`,
      );
    }
    if (peakDay) {
      recommendations.push(
        `Prepare extra capacity for ${peakDay.day} (forecast ${peakDay.forecast} deliveries)`,
      );
    }

    res.json({
      kpis: {
        totalRiders,
        totalRidersGrowthPct: percentage(totalRiders, totalRidersLastWeek),
        activeNow,
        activeNowGrowthPct: percentage(activeNow, activeYesterday),
        ordersInTransit: inTransitNow,
        ordersInTransitGrowthPct: percentage(ordersTodayCount, ordersYesterdayCount),
        deliveredToday,
        deliveredTodayGrowthPct: percentage(deliveredToday, deliveredYesterday),
        delayedDeliveries: delayedToday,
        delayedDeliveriesGrowthPct: percentage(delayedToday, delayedYesterday),
        deliverySuccessRate: successRate7,
        deliverySuccessRateGrowthPct: percentage(successRate7, successRatePrev7),
      },
      chartSeries,
      insights: {
        expectedDeliveries7: future7.length,
        expectedDeliveries7GrowthPct: percentage(future7.length, last7.length),
        peakDay: peakDay ? peakDay.day : null,
        peakDayVolume: peakDay ? peakDay.forecast : 0,
        busiestZone: topZone && topZone.ordersToday > 0 ? topZone.zone : null,
      },
      outcomePrediction,
      statusCounts,
      timingSla,
      schedule,
      zoneDemand,
      riderWorkload,
      urgentAttention,
      recommendations,
      highRiskOrders,
      trackingPins,
      meta: {
        deliveriesTotal: deliveries.length,
        deliveriesLast7: last7.length,
        ridersTotal: ops.length,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Rider management summary failed" });
  }
};

export const getRiderManagementRiders = async (req: Request, res: Response) => {
  try {
    const {
      page = "1",
      limit = "10",
      search = "",
      status = "all",
    } = req.query as Record<string, string>;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const limitNumber = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNumber - 1) * limitNumber;

    let rows = await loadRiderOpsRows();

    if (status && status.toLowerCase() !== "all") {
      const normalized = normalizeLiveStatus(status);
      if (normalized) {
        rows = rows.filter((o) => o.liveStatus === normalized);
      }
    }
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (o) =>
          String(o.riderAutoId || "")
            .toLowerCase()
            .includes(q) ||
          String(o.riderName || "")
            .toLowerCase()
            .includes(q) ||
          String(o.phone || "")
            .toLowerCase()
            .includes(q) ||
          String(o.zone || "")
            .toLowerCase()
            .includes(q),
      );
    }

    rows.sort((a, b) =>
      String(a.riderAutoId || "").localeCompare(String(b.riderAutoId || "")),
    );
    const total = rows.length;
    const data = rows.slice(skip, skip + limitNumber);

    res.json({
      success: true,
      data: data.map(mapRider),
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        total,
        totalPages: Math.ceil(total / limitNumber) || 1,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch riders",
    });
  }
};
