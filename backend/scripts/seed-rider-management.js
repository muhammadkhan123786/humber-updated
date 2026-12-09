/**
 * Seeds RiderMgmtOps + RiderMgmtDelivery for the Rider Management dashboard.
 *
 * Usage (from backend/):  node scripts/seed-rider-management.js
 * Uses MONGO_URI from the environment / .env.
 *
 * NOTE: current location is NOT seeded — the API returns static demo strings.
 */
try {
  require("dotenv").config();
} catch (_) {
  /* dotenv optional */
}
const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/humber";
const SEED_TAG = "rider-management-demo";

/* ------------------------------ helpers ------------------------------ */
function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function atHour(day, hour, minute = 0) {
  const x = new Date(day);
  x.setHours(hour, minute, 0, 0);
  return x;
}
// Deterministic RNG so re-seeding gives a stable-looking dataset
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260609);
const rint = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const fmtTime = (d) =>
  `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const round1 = (n) => Math.round(n * 10) / 10;

/* ------------------------------- data -------------------------------- */
const ZONES = ["North", "Central", "East", "West", "South"];

const ZONE_HUBS = {
  North: ["North Gate Plaza", "Northfield Road, Block A", "North Zone Hub"],
  Central: ["Central Ave, Block C", "Central Market Square", "Central Depot"],
  East: ["East Zone Hub", "East Bridge Road", "Eastgate Retail Park"],
  West: ["West Zone Hub", "Westfield Crossing", "West Park Lane"],
  South: ["South Zone Hub", "Southbank Walk", "South Quay Depot"],
};

const RIDER_NAMES = [
  "Liam Carter", "Noah Bennett", "Oliver Hughes", "Elijah Foster",
  "James Murray", "William Reed", "Benjamin Cole", "Lucas Hayes",
  "Henry Palmer", "Alexander Webb", "Daniel Fisher", "Matthew Ross",
  "Samuel Grant", "Joseph Bishop", "David Hart", "Jack Sutton",
  "Ethan Marsh", "Logan Pierce", "Mason Wells", "Aiden Blake",
  "Ryan Dixon", "Tyler Shaw", "Nathan Cross", "Owen Mills",
];

const CUSTOMERS = [
  "James Anderson", "Sarah Mitchell", "David Chen", "Emma Thompson",
  "Oliver Wright", "Amelia Brown", "Noah Patel", "Sophia Green",
  "Harry Walker", "Isla Roberts", "George Turner", "Ava Collins",
  "Jacob Evans", "Mia Harrison", "Leo Morgan", "Grace Hall",
];

// 24 riders: 6 Available, 7 On Delivery, 3 Returning, 2 Break, 4 Offline, 2 Overdue
const LIVE_STATUS_PLAN = shuffle([
  ...Array(6).fill("Available"),
  ...Array(7).fill("On Delivery"),
  ...Array(3).fill("Returning"),
  ...Array(2).fill("Break"),
  ...Array(4).fill("Offline"),
  ...Array(2).fill("Overdue"),
]);

function buildScheduleBlocks(zone, liveStatus, idx, nowHour) {
  const shiftStart = liveStatus === "Offline" ? 16 : 8 + (idx % 3);
  const raw = [
    { label: `${zone} Run 1`, start: shiftStart, span: 2.5 },
    { label: "Break", start: shiftStart + 2.5, span: 0.5, isBreak: true },
    { label: `${zone} Run 2`, start: shiftStart + 3, span: 2.5 },
    { label: "Return to Hub", start: shiftStart + 5.5, span: 1 },
    { label: `${zone} Run 3`, start: shiftStart + 6.5, span: 2 },
  ];
  return raw.map((b) => {
    let status;
    if (b.isBreak) status = "Break";
    else if (b.start + b.span <= nowHour) status = "Completed";
    else if (b.start <= nowHour) status = "In Progress";
    else status = "Upcoming";
    return { label: b.label, start: b.start, span: b.span, status };
  });
}

/* -------------------------------- main -------------------------------- */
async function main() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  console.log("Connected", MONGO_URI);

  await db.collection("ridermgmtdeliveries").deleteMany({ seedTag: SEED_TAG });
  await db.collection("ridermgmtops").deleteMany({ seedTag: SEED_TAG });

  const now = new Date();
  const today = startOfDay(now);
  const nowHour = now.getHours() + now.getMinutes() / 60;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const year = now.getFullYear();

  /* ----- riders (ops base) ----- */
  const riders = RIDER_NAMES.map((name, idx) => ({
    riderAutoId: `RDR-${1001 + idx}`,
    riderName: name,
    phone: `+44 7700 900${String(100 + idx * 7).slice(-3)}`,
    zone: ZONES[idx % ZONES.length],
    liveStatus: LIVE_STATUS_PLAN[idx],
    idx,
  }));

  /* ----- deliveries ----- */
  const deliveries = [];
  let seq = 1;
  const push = (orderDate, rider, status, etaMinutes, aiRiskLabel) => {
    deliveries.push({
      orderNumber: `DLV-${year}-${String(seq).padStart(4, "0")}`,
      orderDate,
      riderAutoId: rider.riderAutoId,
      riderName: rider.riderName,
      customerName: pick(CUSTOMERS),
      zone: rider.zone,
      status,
      etaMinutes,
      aiRiskLabel,
      seedTag: SEED_TAG,
      isActive: true,
      isDeleted: false,
      createdAt: orderDate,
      updatedAt: new Date(),
    });
    seq += 1;
  };

  // Past 14 days — finished deliveries only. Last 7 days ~94% success,
  // previous 7 days slightly lower so the KPI delta is real.
  const buildPastStatuses = (n, successPct) => {
    const delivered = Math.round((n * successPct) / 100);
    const rest = n - delivered;
    const delayed = Math.max(1, Math.round(rest * 0.5));
    const cancelled = Math.max(0, Math.round(rest * 0.25));
    const notDelivered = Math.max(0, rest - delayed - cancelled);
    return shuffle([
      ...Array(delivered).fill("Delivered"),
      ...Array(delayed).fill("Delayed"),
      ...Array(cancelled).fill("Cancelled"),
      ...Array(notDelivered).fill("NotDelivered"),
    ]);
  };

  const pastSlots = [];
  for (let d = -14; d <= -1; d++) {
    const weekday = addDays(today, d).getDay();
    const count = weekday === 0 || weekday === 6 ? rint(6, 7) : rint(8, 10);
    for (let c = 0; c < count; c++) pastSlots.push({ d, c });
  }
  // KPI window "last 7 days" = offsets -6..0 (today included, which already
  // carries 2 delayed deliveries), so past days are seeded a bit higher.
  const lastSlots = pastSlots.filter((s) => s.d >= -6);
  const prevSlots = pastSlots.filter((s) => s.d < -6);
  const lastStatuses = buildPastStatuses(lastSlots.length, 96.8);
  const prevStatuses = buildPastStatuses(prevSlots.length, 92.6);

  const pushPast = (slot, status) => {
    const day = addDays(today, slot.d);
    const rider = pick(riders);
    const when = atHour(day, 8 + (slot.c % 11), rint(0, 59));
    let eta;
    let risk = "Low";
    if (status === "Delivered") {
      eta = rint(18, 36);
    } else if (status === "Delayed") {
      eta = rint(42, 65);
      risk = "Delay Risk";
    } else {
      eta = rint(25, 45);
      risk = "Failure Risk";
    }
    push(when, rider, status, eta, risk);
  };
  lastSlots.forEach((s, i) => pushPast(s, lastStatuses[i]));
  prevSlots.forEach((s, i) => pushPast(s, prevStatuses[i]));

  // Today — aligned with each rider's live status
  const todayWhen = () =>
    atHour(
      today,
      0,
      Math.max(1, Math.floor(rand() * Math.max(30, nowMinutes - 20))),
    );
  let riskyTransitLeft = 4; // in-transit orders carrying elevated AI risk
  riders.forEach((r) => {
    if (r.liveStatus === "On Delivery") {
      const orders = r.idx % 3 === 0 ? 2 : 1;
      for (let i = 0; i < orders; i++) {
        const risky = riskyTransitLeft > 0 && rand() < 0.5;
        if (risky) riskyTransitLeft -= 1;
        push(
          todayWhen(),
          r,
          "InTransit",
          rint(12, 34),
          risky ? pick(["Delay Risk", "Failure Risk"]) : "Low",
        );
      }
      if (r.idx % 2 === 0) push(todayWhen(), r, "Delivered", rint(18, 32), "Low");
    } else if (r.liveStatus === "Overdue") {
      push(todayWhen(), r, "InTransit", rint(35, 52), "Delay Risk");
      push(todayWhen(), r, "Delayed", rint(48, 70), "Delay Risk");
    } else if (r.liveStatus === "Returning") {
      push(todayWhen(), r, "Delivered", rint(18, 30), "Low");
    } else if (r.liveStatus === "Available") {
      if (r.idx % 3 !== 0) push(todayWhen(), r, "Delivered", rint(16, 30), "Low");
    } else if (r.liveStatus === "Break") {
      if (r.idx % 2 === 0) push(todayWhen(), r, "Delivered", rint(18, 30), "Low");
    }
  });

  // Next 7 days — scheduled pipeline used for the AI forecast
  const futureCounts = [5, 6, 8, 9, 7, 5, 4]; // mid-week peak
  const futureTotal = futureCounts.reduce((s, n) => s + n, 0);
  const delayRiskN = Math.round(futureTotal * 0.08);
  const failRiskN = Math.round(futureTotal * 0.04);
  const futureRisks = shuffle([
    ...Array(delayRiskN).fill("Delay Risk"),
    ...Array(failRiskN).fill("Failure Risk"),
    ...Array(futureTotal - delayRiskN - failRiskN).fill("Low"),
  ]);
  const schedulable = riders.filter((r) => r.liveStatus !== "Offline");
  let fi = 0;
  futureCounts.forEach((count, i) => {
    const day = addDays(today, i + 1);
    for (let c = 0; c < count; c++) {
      push(
        atHour(day, 8 + (c % 11), rint(0, 59)),
        pick(schedulable),
        "InTransit",
        rint(18, 40),
        futureRisks[fi++],
      );
    }
  });

  /* ----- ops rows (derived from today's deliveries so numbers agree) ----- */
  const todayStart = today.getTime();
  const todayEnd = addDays(today, 1).getTime();
  const ops = riders.map((r) => {
    const mine = deliveries.filter(
      (d) =>
        d.riderAutoId === r.riderAutoId &&
        d.orderDate.getTime() >= todayStart &&
        d.orderDate.getTime() < todayEnd,
    );
    const inTransit = mine.filter((d) => d.status === "InTransit").length;
    const riskyMine = mine.find(
      (d) => d.status === "InTransit" && d.aiRiskLabel !== "Low",
    );

    let onTimePct = round1(88 + rand() * 11);
    let avgEtaMinutes = rint(20, 34);
    let aiRiskLabel = riskyMine ? riskyMine.aiRiskLabel : "Low";
    let nextStopTime = null;
    if (r.liveStatus === "Overdue") {
      onTimePct = round1(76 + rand() * 8);
      avgEtaMinutes = rint(42, 58);
      aiRiskLabel = "Delay Risk";
      nextStopTime = fmtTime(new Date(now.getTime() - rint(6, 14) * 60000));
    } else if (r.liveStatus === "On Delivery") {
      nextStopTime = fmtTime(new Date(now.getTime() + rint(6, 35) * 60000));
    } else if (r.liveStatus === "Returning") {
      nextStopTime = fmtTime(new Date(now.getTime() + rint(10, 25) * 60000));
    }

    const isNewHire = r.idx >= RIDER_NAMES.length - 4;
    const createdAt = addDays(now, isNewHire ? -3 : -30);

    const hubs = ZONE_HUBS[r.zone] || ZONE_HUBS.Central;
    return {
      riderAutoId: r.riderAutoId,
      riderName: r.riderName,
      phone: r.phone,
      zone: r.zone,
      liveStatus: r.liveStatus,
      ordersToday: mine.length,
      inTransit,
      onTimePct,
      avgEtaMinutes,
      currentLocation: hubs[r.idx % hubs.length],
      nextStopTime,
      aiRiskLabel,
      rating: round1(4.1 + rand() * 0.8),
      scheduleBlocks: buildScheduleBlocks(r.zone, r.liveStatus, r.idx, nowHour),
      seedTag: SEED_TAG,
      isActive: true,
      isDeleted: false,
      createdAt,
      updatedAt: new Date(),
    };
  });

  await db.collection("ridermgmtops").insertMany(ops);
  await db.collection("ridermgmtdeliveries").insertMany(deliveries);

  /* ----- report ----- */
  const inRange = (d, a, b) => d.orderDate >= a && d.orderDate < b;
  const todayList = deliveries.filter((d) => inRange(d, today, addDays(today, 1)));
  const last7 = deliveries.filter((d) => inRange(d, addDays(today, -6), addDays(today, 1)));
  const fin = last7.filter((d) => d.status !== "InTransit");
  const successPct = fin.length
    ? round1((fin.filter((d) => d.status === "Delivered").length / fin.length) * 100)
    : 0;

  console.log("Inserted riders (ops):", ops.length);
  console.log("Inserted deliveries:", deliveries.length);
  console.log(
    "  past 14 days:",
    deliveries.filter((d) => d.orderDate < today).length,
    "| today:",
    todayList.length,
    "| next 7 days:",
    deliveries.filter((d) => d.orderDate >= addDays(today, 1)).length,
  );
  console.log("Rider status:", ops.reduce((m, o) => ((m[o.liveStatus] = (m[o.liveStatus] || 0) + 1), m), {}));
  console.log("Today by status:", todayList.reduce((m, d) => ((m[d.status] = (m[d.status] || 0) + 1), m), {}));
  console.log("Success rate (last 7 days):", successPct + "%");
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
