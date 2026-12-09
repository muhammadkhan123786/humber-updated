/**
 * Seeds SalesMgmtOrder + SalesInventoryAlert for Sales Management dashboard.
 */
const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/humber";
const SEED_TAG = "sales-management-demo";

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
function atTime(day, h, m = 0) {
  const x = new Date(day);
  x.setHours(h, m, 0, 0);
  return x;
}

const PRODUCTS = [
  { name: "Mobility Scooter Pro", price: 1299.0 },
  { name: "Battery 12V", price: 89.99 },
  { name: "Scooter Cover", price: 45.99 },
  { name: "Front Light Assembly", price: 34.99 },
  { name: "Premium Mobility Scooter", price: 1599.0 },
  { name: "Tyre 260x85", price: 39.99 },
];

const CUSTOMERS = [
  ["James Anderson", "james.a@email.com", "07700 900123", "15 Victoria Street", "Leeds", "LS1 6AG"],
  ["Sarah Mitchell", "sarah.m@email.com", "07700 900234", "42 King Road", "Manchester", "M1 2AB"],
  ["David Chen", "david.c@email.com", "07700 900345", "8 Queen Avenue", "Birmingham", "B1 1AA"],
  ["Emma Thompson", "emma.t@email.com", "07700 900456", "27 Church Lane", "Bristol", "BS1 4DJ"],
  ["Oliver Wright", "oliver.w@email.com", "07700 900567", "91 High Street", "Sheffield", "S1 2HJ"],
  ["Amelia Brown", "amelia.b@email.com", "07700 900678", "3 Park View", "Liverpool", "L1 8JQ"],
  ["Noah Patel", "noah.p@email.com", "07700 900789", "56 Station Road", "Nottingham", "NG1 5FS"],
  ["Sophia Green", "sophia.g@email.com", "07700 900890", "12 Bridge Street", "Leicester", "LE1 3SH"],
];

const DRIVERS = ["John Smith", "Sarah Green", "Mike Williams", "Emma Brown", null];
const SOURCES = ["ebay", "amazon", "website", "store"];
const PAYMENTS = ["Paid", "Paid", "Paid", "Pending"];
const FULFILLMENTS = [
  "Pending",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
  "Returned",
];

function riskFor(fulfillment, idx) {
  if (fulfillment === "Returned") return { score: 55, label: "Return Risk" };
  if (fulfillment === "Pending" && idx % 3 === 0)
    return { score: 42, label: "Delay Risk" };
  if (idx % 5 === 0) return { score: 18, label: "Fraud Risk" };
  return { score: 8, label: "Low" };
}

async function main() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;
  console.log("Connected", MONGO_URI);

  await db.collection("salesmgmtorders").deleteMany({ seedTag: SEED_TAG });
  await db.collection("salesinventoryalerts").deleteMany({ seedTag: SEED_TAG });

  const today = startOfDay(new Date());
  const orders = [];
  let seq = 1;

  const pushOrder = (dayOffset, hour, source, fulfillment, customerIdx, productIdxs, driverIdx) => {
    const day = addDays(today, dayOffset);
    const customer = CUSTOMERS[customerIdx % CUSTOMERS.length];
    const items = productIdxs.map((pi) => {
      const p = PRODUCTS[pi % PRODUCTS.length];
      const qty = 1 + ((pi + customerIdx) % 2);
      return { name: p.name, quantity: qty, price: p.price };
    });
    const totalAmount = items.reduce((s, i) => s + i.quantity * i.price, 0);
    const itemsCount = items.reduce((s, i) => s + i.quantity, 0);
    const risk = riskFor(fulfillment, seq);
    const driver =
      ["Shipped", "Delivered", "Packed"].includes(fulfillment)
        ? DRIVERS[driverIdx % DRIVERS.length]
        : fulfillment === "Pending"
          ? null
          : DRIVERS[(driverIdx + 1) % DRIVERS.length];

    orders.push({
      orderNumber: `ORD-2026-${String(seq).padStart(3, "0")}`,
      orderDate: atTime(day, hour, (seq * 7) % 60),
      source,
      customerName: customer[0],
      customerEmail: customer[1],
      customerPhone: customer[2],
      addressLine1: customer[3],
      city: customer[4],
      postcode: customer[5],
      country: "United Kingdom",
      items,
      itemsCount,
      totalAmount: Math.round(totalAmount * 100) / 100,
      paymentStatus: fulfillment === "Returned" ? "Refunded" : PAYMENTS[seq % PAYMENTS.length],
      fulfillmentStatus: fulfillment,
      driverName: driver || undefined,
      trackingNumber: driver ? `TRK-2026-${String(seq).padStart(3, "0")}` : undefined,
      aiRiskScore: risk.score,
      aiRiskLabel: risk.label,
      seedTag: SEED_TAG,
      isActive: true,
      isDeleted: false,
      createdAt: atTime(day, hour),
      updatedAt: new Date(),
    });
    seq += 1;
  };

  // Historical last 10 days — multiple orders/day for chart + KPIs
  for (let d = -9; d <= -1; d++) {
    const count = 2 + ((Math.abs(d) + 1) % 3);
    for (let c = 0; c < count; c++) {
      pushOrder(
        d,
        9 + c * 3,
        SOURCES[(Math.abs(d) + c) % SOURCES.length],
        FULFILLMENTS[(Math.abs(d) + c) % 5], // avoid too many returned in history
        (Math.abs(d) + c) % CUSTOMERS.length,
        [c % PRODUCTS.length, (c + 2) % PRODUCTS.length],
        c,
      );
    }
  }

  // Today — 8 showcase orders like mockup
  const todaySpecs = [
    ["ebay", "Pending", 0, [1, 2], 0],
    ["amazon", "Processing", 1, [0], 1],
    ["website", "Packed", 2, [4], 2],
    ["store", "Shipped", 3, [1], 0],
    ["ebay", "Delivered", 4, [0, 3], 1],
    ["amazon", "Returned", 5, [2], 3],
    ["website", "Processing", 6, [1, 5], 2],
    ["store", "Pending", 7, [0], null],
  ];
  todaySpecs.forEach((spec, i) => {
    pushOrder(0, 8 + i, spec[0], spec[1], spec[2], spec[3], spec[4] ?? i);
  });

  // Future 14 days forecast volume (real scheduled/pipeline orders)
  for (let d = 1; d <= 14; d++) {
    const peak = d >= 3 && d <= 6;
    const count = peak ? 3 : 2;
    for (let c = 0; c < count; c++) {
      pushOrder(
        d,
        10 + c * 2,
        SOURCES[(d + c) % SOURCES.length],
        "Pending",
        (d + c) % CUSTOMERS.length,
        [(d + c) % PRODUCTS.length],
        c,
      );
    }
  }

  await db.collection("salesmgmtorders").insertMany(orders);

  const alerts = [
    { name: "Battery 12V", sku: "BAT-12V-001", unitsLeft: 4, leadDays: 3 },
    { name: "Scooter Cover", sku: "COV-WP-001", unitsLeft: 7, leadDays: 5 },
    { name: "Front Light Assembly", sku: "LIGHT-F-001", unitsLeft: 6, leadDays: 4 },
  ].map((a) => ({
    ...a,
    seedTag: SEED_TAG,
    isActive: true,
    isDeleted: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));
  await db.collection("salesinventoryalerts").insertMany(alerts);

  console.log("Inserted orders:", orders.length);
  console.log(
    "Today orders:",
    orders.filter((o) => startOfDay(o.orderDate).getTime() === today.getTime()).length,
  );
  console.log("Alerts:", alerts.length);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
