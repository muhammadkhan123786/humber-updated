/**
 * Seeds all InvMgmt* collections for Inventory Management dashboard (fully dynamic).
 * Usage (from backend/): node scripts/seed-inventory-management.js
 */
try {
  require("dotenv").config();
} catch (_) {}
const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/humber";
const SEED_TAG = "inventory-management-demo";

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
const rand = mulberry32(20261209);
const rint = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const WAREHOUSES = [
  { name: "Main Warehouse", code: "MW" },
  { name: "North Depot", code: "ND" },
  { name: "South Depot", code: "SD" },
  { name: "Service Center", code: "SC" },
];

const CATALOG = [
  { name: "Mobility Scooter Pro X", category: "Mobility Scooters", emoji: "🛵", cost: 1000 },
  { name: "Premium Mobility Scooter", category: "Mobility Scooters", emoji: "🛴", cost: 1299 },
  { name: "Compact City Scooter", category: "Mobility Scooters", emoji: "🚲", cost: 649 },
  { name: "Battery 12V", category: "Batteries", emoji: "🔋", cost: 89 },
  { name: "Battery 24V Heavy Duty", category: "Batteries", emoji: "🔋", cost: 149 },
  { name: "Lithium Pack 36V", category: "Batteries", emoji: "⚡", cost: 219 },
  { name: "Front Light Assembly", category: "Parts", emoji: "💡", cost: 34 },
  { name: "Rear Wheel Kit", category: "Parts", emoji: "⚙️", cost: 56 },
  { name: "Brake Cable Set", category: "Parts", emoji: "🔧", cost: 18 },
  { name: "Handle Grip Pair", category: "Parts", emoji: "🖐️", cost: 12 },
  { name: "Scooter Cover", category: "Covers", emoji: "🧥", cost: 45 },
  { name: "All-Weather Cover XL", category: "Covers", emoji: "🧥", cost: 69 },
  { name: "Seat Cushion Deluxe", category: "Accessories", emoji: "🪑", cost: 39 },
  { name: "Basket Front Mount", category: "Accessories", emoji: "🧺", cost: 29 },
  { name: "Phone Holder Kit", category: "Accessories", emoji: "📱", cost: 15 },
  { name: "Smart Charger 2A", category: "Chargers", emoji: "🔌", cost: 49 },
  { name: "Fast Charger 5A", category: "Chargers", emoji: "🔌", cost: 79 },
  { name: "USB Dual Port Adapter", category: "Chargers", emoji: "🔌", cost: 22 },
  { name: "Side Mirror Pair", category: "Accessories", emoji: "🪞", cost: 26 },
  { name: "Horn Module", category: "Parts", emoji: "📯", cost: 19 },
  { name: "Controller Board", category: "Parts", emoji: "🖥️", cost: 120 },
  { name: "Throttle Assembly", category: "Parts", emoji: "🎛️", cost: 42 },
  { name: "Storage Bag Rear", category: "Accessories", emoji: "🎒", cost: 35 },
  { name: "LED Strip Kit", category: "Accessories", emoji: "✨", cost: 28 },
];

function stockStatusFor(qty, reorder) {
  if (qty <= 0) return "Out of Stock";
  if (qty <= reorder) return "Low Stock";
  if (qty >= reorder * 6) return "Overstock";
  return "In Stock";
}

function aiRec(status, reorder) {
  if (status === "Out of Stock") return `Reorder ${Math.max(20, reorder * 5)} units`;
  if (status === "Low Stock") return `Reorder ${Math.max(20, reorder * 3)} units`;
  if (status === "Overstock") return "Promote / transfer stock";
  return "Maintain (Demand ↑ 18%)";
}

async function main() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  console.log("Connected", MONGO_URI);

  const cols = [
    "invmgmtproducts",
    "invmgmtdemands",
    "invmgmtwarehouses",
    "invmgmtmovements",
    "invmgmtjourneysteps",
    "invmgmtkpibaselines",
  ];
  for (const c of cols) {
    await db.collection(c).deleteMany({ seedTag: SEED_TAG });
  }

  const now = new Date();
  const today = startOfDay(now);

  const products = CATALOG.map((item, idx) => {
    const wh = WAREHOUSES[idx % WAREHOUSES.length];
    const reorder =
      item.category === "Mobility Scooters"
        ? 4
        : item.category === "Batteries"
          ? 12
          : 8;
    let stockQty;
    if (idx % 11 === 0) stockQty = 0;
    else if (idx % 5 === 0) stockQty = rint(1, Math.max(1, reorder - 1));
    else if (idx % 7 === 0) stockQty = rint(reorder * 6, reorder * 9);
    else stockQty = rint(reorder + 2, reorder * 4);
    if (idx === 0) stockQty = 68;
    const status = stockStatusFor(stockQty, reorder);
    const aisle = String.fromCharCode(65 + (idx % 6));
    const bin = `${wh.code}-${aisle}-${String(idx % 12).padStart(2, "0")}`;
    const digits = String(1000 + idx);
    return {
      sku: idx === 0 ? "MSC-001" : `SKU-${1000 + idx}`,
      name: item.name,
      category: item.category,
      warehouse: wh.name,
      binLocation: bin,
      barcode: `5060${digits.padStart(9, "0")}`,
      serialNo: idx === 0 ? "MSCX789456" : `SN${digits}${rint(100, 999)}`,
      batchCode: `B-2026-${String(idx + 1).padStart(3, "0")}`,
      stockQty,
      reservedQty: Math.min(
        stockQty,
        rint(0, Math.ceil(Math.max(1, stockQty) * 0.28)),
      ),
      inboundQty: status === "Out of Stock" ? rint(10, 40) : rint(0, 18),
      inTransitQty: idx % 3 === 0 ? rint(4, 28) : rint(0, 8),
      damagedQty: idx % 9 === 0 ? rint(1, 3) : 0,
      quarantineQty: idx % 10 === 0 ? rint(1, 2) : 0,
      reorderPoint: reorder,
      unitCost: item.cost,
      daysLeft:
        status === "Out of Stock"
          ? 0
          : status === "Low Stock"
            ? rint(2, 8)
            : status === "Overstock"
              ? rint(95, 140)
              : rint(12, 55),
      leadTimeDays: rint(4, 9),
      lastScanAt: addDays(now, -rint(0, 2)),
      stockStatus: status,
      aiRecommendation: aiRec(status, reorder),
      imageEmoji: item.emoji,
      isFeatured: idx === 0,
      seedTag: SEED_TAG,
      isActive: true,
      isDeleted: false,
      createdAt: addDays(now, -rint(5, 40)),
      updatedAt: now,
    };
  });
  // Featured mockup-aligned codes
  products[0].barcode = "5060123456789";
  products[0].serialNo = "MSCX789456";
  products[0].batchCode = "B-2026-011";
  products[0].binLocation = "MW-A-03";
  products[0].reservedQty = 10;
  products[0].leadTimeDays = 6;

  const demand = [];
  for (let i = -14; i <= 14; i++) {
    const day = addDays(today, i);
    const base = 40 + Math.round(12 * Math.sin(i / 3)) + rint(0, 8);
    const weekend = day.getDay() === 0 || day.getDay() === 6 ? 0.75 : 1;
    const peakBoost = i >= 7 && i <= 9 ? 1.34 : 1;
    const units = Math.max(8, Math.round(base * weekend * peakBoost));
    demand.push({
      dateKey: day.toISOString().slice(0, 10),
      dayOffset: i,
      historical: i <= 0 ? units : null,
      forecast:
        i >= 0 ? Math.round(units * (i === 0 ? 1 : 1.08 + i * 0.01)) : null,
      seedTag: SEED_TAG,
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    });
  }

  const warehouses = WAREHOUSES.map((wh) => {
    const list = products.filter((p) => p.warehouse === wh.name);
    const stockOnHand = list.reduce((s, p) => s + (p.stockQty || 0), 0);
    return {
      name: wh.name,
      code: wh.code,
      skuCount: list.length,
      stockOnHand,
      capacityPct: Math.min(98, 40 + list.length * 7 + rint(0, 12)),
      seedTag: SEED_TAG,
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    };
  });

  const users = ["A. Khan", "S. Ahmed", "J. Patel", "M. Ali", "R. Singh"];
  const activities = [
    { activity: "Stock In", sign: 1 },
    { activity: "Reserved", sign: -1 },
    { activity: "Picked", sign: -1 },
    { activity: "Stock Out", sign: -1 },
    { activity: "Transfer In", sign: 1 },
    { activity: "QC Hold", sign: -1 },
  ];
  const movements = Array.from({ length: 10 }).map((_, i) => {
    const act = activities[i % activities.length];
    const qty = rint(2, 24) * act.sign;
    const minsAgo = 15 + i * 37;
    const occurredAt = new Date(now.getTime() - minsAgo * 60 * 1000);
    const hh = String(occurredAt.getHours()).padStart(2, "0");
    const mm = String(occurredAt.getMinutes()).padStart(2, "0");
    return {
      timeLabel: `${hh}:${mm}`,
      occurredAt,
      reference: `MOV-${98200 + i}`,
      activity: act.activity,
      qty,
      userName: pick(users),
      seedTag: SEED_TAG,
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    };
  });

  const journey = [
    { key: "po", label: "Purchase Order", detail: "PO-7843", status: "done", icon: "check", sortOrder: 1 },
    { key: "dispatch", label: "Supplier Dispatch", detail: "", status: "done", icon: "check", sortOrder: 2 },
    { key: "transit", label: "In Transit", detail: "2 days", status: "done", icon: "truck", sortOrder: 3 },
    { key: "grn", label: "Goods Received", detail: "GRN-5561", status: "done", icon: "check", sortOrder: 4 },
    { key: "qc", label: "Quality Inspection", detail: "Passed", status: "done", icon: "check", sortOrder: 5 },
    { key: "bin", label: "Warehouse Bin", detail: "MW-A-03", status: "done", icon: "check", sortOrder: 6 },
    { key: "reserved", label: "Reserved", detail: "10 units", status: "done", icon: "check", sortOrder: 7 },
    { key: "picked", label: "Picked & Packed", detail: "PK-3381", status: "done", icon: "check", sortOrder: 8 },
    { key: "dispatched", label: "Dispatched", detail: "DS-7710", status: "done", icon: "check", sortOrder: 9 },
    { key: "delivered", label: "Delivered", detail: "Cust. #4821", status: "done", icon: "check", sortOrder: 10 },
    { key: "return", label: "Return / Service", detail: "-", status: "pending", icon: "return", sortOrder: 11 },
  ].map((s) => ({
    ...s,
    seedTag: SEED_TAG,
    isDeleted: false,
    createdAt: now,
    updatedAt: now,
  }));

  const stockOnHand = products.reduce((s, p) => s + p.stockQty, 0);
  const inventoryValue = products.reduce(
    (s, p) => s + p.stockQty * p.unitCost,
    0,
  );
  const reservedStock = products.reduce((s, p) => s + p.reservedQty, 0);
  const inTransit = products.reduce((s, p) => s + p.inTransitQty, 0);
  const lowStock = products.filter((p) => p.stockStatus === "Low Stock").length;
  const outOfStock = products.filter(
    (p) => p.stockStatus === "Out of Stock",
  ).length;
  const avgLead =
    products.reduce((s, p) => s + p.leadTimeDays, 0) / products.length;

  // Prior period baselines (slightly worse) so growth % is DB-driven
  const baseline = {
    totalSkus: Math.max(1, products.length - 3),
    stockOnHand: Math.round(stockOnHand * 0.89),
    inventoryValue: Math.round(inventoryValue * 0.905),
    lowStock: lowStock + 2,
    outOfStock: outOfStock + 1,
    inTransit: Math.round(inTransit * 0.8),
    reservedStock: Math.round(reservedStock * 0.91),
    avgLeadTimeDays: Math.round((avgLead + 1) * 10) / 10,
    seedTag: SEED_TAG,
    isDeleted: false,
    createdAt: now,
    updatedAt: now,
  };

  await db.collection("invmgmtproducts").insertMany(products);
  await db.collection("invmgmtdemands").insertMany(demand);
  await db.collection("invmgmtwarehouses").insertMany(warehouses);
  await db.collection("invmgmtmovements").insertMany(movements);
  await db.collection("invmgmtjourneysteps").insertMany(journey);
  await db.collection("invmgmtkpibaselines").insertMany([baseline]);

  console.log("Inserted products:", products.length);
  console.log("Inserted demand:", demand.length);
  console.log("Inserted warehouses:", warehouses.length);
  console.log("Inserted movements:", movements.length);
  console.log("Inserted journey steps:", journey.length);
  console.log("Inserted KPI baseline: 1");
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
