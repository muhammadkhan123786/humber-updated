import { Request, Response } from "express";
import {
  INV_STOCK_STATUSES,
  INV_WAREHOUSES,
  INV_WAREHOUSE_CODES,
  InvMgmtDemand,
  InvMgmtJourneyStep,
  InvMgmtKpiBaseline,
  InvMgmtMovement,
  InvMgmtWarehouse,
} from "../../models/inventory/inventory.mgmt.models";
import { ProductModal } from "../../models/product.models";

const percentage = (current: number, last: number) => {
  if (last === 0) return current === 0 ? 0 : 100;
  return Math.round(((current - last) / last) * 1000) / 10;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

const money = (n: number) => Math.round(n * 100) / 100;

type InvRow = {
  _id: any;
  sku: string;
  name: string;
  category: string;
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
  stockStatus: string;
  aiRecommendation: string;
  imageEmoji: string;
  isFeatured?: boolean;
};

function normalizeStockStatus(
  raw: string | undefined,
  qty: number,
  reorderPoint: number,
  maxStockLevel: number,
): string {
  const key = String(raw || "")
    .toLowerCase()
    .replace(/\s+/g, "-");
  if (key === "out-of-stock" || qty <= 0) return "Out of Stock";
  if (key === "low-stock" || (reorderPoint > 0 && qty <= reorderPoint))
    return "Low Stock";
  if (key === "overstock" || (maxStockLevel > 0 && qty >= maxStockLevel))
    return "Overstock";
  if (key === "in-stock" || key === "available") return "In Stock";
  if (qty <= 0) return "Out of Stock";
  if (reorderPoint > 0 && qty <= reorderPoint) return "Low Stock";
  return "In Stock";
}

function aiForStatus(status: string): string {
  if (status === "Out of Stock" || status === "Low Stock") return "Reorder";
  if (status === "Overstock") return "Excess";
  return "Monitor";
}

/** Map live Product (+ attributes) docs into InvMgmt-shaped rows. */
function mapLiveProducts(docs: any[]): InvRow[] {
  return docs.map((p) => {
    const attrs = Array.isArray(p.attributes) ? p.attributes : [];
    const stockQty = attrs.reduce(
      (s: number, a: any) => s + Number(a?.stock?.stockQuantity || 0),
      0,
    );
    const primary = attrs[0] || {};
    const stock = primary.stock || {};
    const pricing = Array.isArray(primary.pricing) ? primary.pricing[0] : null;
    const reorderPoint = Number(stock.reorderPoint || 0);
    const maxStockLevel = Number(stock.maxStockLevel || 0);
    const leadTimeDays = Number(stock.leadTimeDays || 0);
    const unitCost = Number(pricing?.costPrice || 0);
    const stockStatus = normalizeStockStatus(
      stock.stockStatus,
      stockQty,
      reorderPoint,
      maxStockLevel,
    );
    const categoryName =
      p.categoryId?.categoryName ||
      p.brand ||
      p.manufacturer ||
      "Uncategorized";
    const warehouse =
      stock.stockLocation ||
      stock.warehouseName ||
      (stock.warehouseId?.name ? String(stock.warehouseId.name) : "") ||
      "Main Warehouse";
    const daysLeft =
      reorderPoint > 0 && stockQty > 0
        ? Math.max(1, Math.round((stockQty / Math.max(1, reorderPoint)) * 14))
        : stockQty > 0
          ? 30
          : 0;

    return {
      _id: p._id,
      sku: p.sku || primary.sku || "",
      name: p.productName || p.name || "Unnamed product",
      category: categoryName,
      warehouse,
      binLocation: stock.binLocation || "",
      barcode: p.barcode || "",
      serialNo: "",
      batchCode: "",
      stockQty,
      reservedQty: 0,
      inboundQty: 0,
      inTransitQty: 0,
      damagedQty: 0,
      quarantineQty: 0,
      reorderPoint,
      unitCost,
      daysLeft,
      leadTimeDays,
      lastScanAt: p.updatedAt || null,
      stockStatus,
      aiRecommendation: aiForStatus(stockStatus),
      imageEmoji: "📦",
      isFeatured: Boolean(stock.featured),
    };
  });
}

function mapProduct(p: InvRow) {
  return {
    id: String(p._id),
    sku: p.sku,
    name: p.name,
    category: p.category,
    warehouse: p.warehouse,
    binLocation: p.binLocation || "",
    barcode: p.barcode || "",
    serialNo: p.serialNo || "",
    batchCode: p.batchCode || "",
    stockQty: p.stockQty ?? 0,
    reservedQty: p.reservedQty ?? 0,
    availableQty: Math.max(0, (p.stockQty || 0) - (p.reservedQty || 0)),
    inboundQty: p.inboundQty ?? 0,
    inTransitQty: p.inTransitQty ?? 0,
    reorderPoint: p.reorderPoint ?? 0,
    unitCost: p.unitCost ?? 0,
    stockValue: money((p.stockQty || 0) * (p.unitCost || 0)),
    daysLeft: p.daysLeft ?? 0,
    leadTimeDays: p.leadTimeDays ?? 0,
    lastScanAt: p.lastScanAt || null,
    stockStatus: p.stockStatus,
    aiRecommendation: p.aiRecommendation || "Monitor",
    imageEmoji: p.imageEmoji || "📦",
  };
}

async function loadLiveInventoryRows(): Promise<InvRow[]> {
  const docs = await ProductModal.find({ isDeleted: { $ne: true } })
    .populate({ path: "categoryId", select: "categoryName" })
    .lean();
  return mapLiveProducts(docs);
}

export const getInventoryManagementSummary = async (
  _req: Request,
  res: Response,
) => {
  try {
    const [products, demand, warehouses, movements, journeySteps, baseline] =
      await Promise.all([
        loadLiveInventoryRows(),
        InvMgmtDemand.find({ isDeleted: false }).sort({ dayOffset: 1 }).lean(),
        InvMgmtWarehouse.find({ isDeleted: false }).sort({ name: 1 }).lean(),
        InvMgmtMovement.find({ isDeleted: false })
          .sort({ occurredAt: -1 })
          .limit(12)
          .lean(),
        InvMgmtJourneyStep.find({ isDeleted: false })
          .sort({ sortOrder: 1 })
          .lean(),
        InvMgmtKpiBaseline.findOne({ isDeleted: false })
          .sort({ updatedAt: -1 })
          .lean(),
      ]);

    const totalSkus = products.length;
    const stockOnHand = products.reduce((s, p) => s + (p.stockQty || 0), 0);
    const reservedStock = products.reduce(
      (s, p) => s + (p.reservedQty || 0),
      0,
    );
    const inTransit = products.reduce((s, p) => s + (p.inTransitQty || 0), 0);
    const availableUnits = products.reduce(
      (s, p) => s + Math.max(0, (p.stockQty || 0) - (p.reservedQty || 0)),
      0,
    );
    const damaged = products.reduce((s, p) => s + (p.damagedQty || 0), 0);
    const quarantine = products.reduce(
      (s, p) => s + (p.quarantineQty || 0),
      0,
    );

    const lowStock = products.filter((p) => p.stockStatus === "Low Stock").length;
    const outOfStock = products.filter(
      (p) => p.stockStatus === "Out of Stock",
    ).length;
    const overstock = products.filter(
      (p) => p.stockStatus === "Overstock",
    ).length;
    const inventoryValue = money(
      products.reduce((s, p) => s + (p.stockQty || 0) * (p.unitCost || 0), 0),
    );
    const reorderNeeded = products.filter(
      (p) => (p.stockQty || 0) <= (p.reorderPoint || 0),
    ).length;

    const avgLeadTimeDays = products.length
      ? round1(
          products.reduce((s, p) => s + (p.leadTimeDays || 0), 0) /
            products.length,
        )
      : 0;

    const hasBaseline = Boolean(baseline);
    const prior = hasBaseline
      ? {
          totalSkus: baseline!.totalSkus ?? totalSkus,
          stockOnHand: baseline!.stockOnHand ?? stockOnHand,
          inventoryValue: baseline!.inventoryValue ?? inventoryValue,
          lowStock: baseline!.lowStock ?? lowStock,
          outOfStock: baseline!.outOfStock ?? outOfStock,
          inTransit: baseline!.inTransit ?? inTransit,
          reservedStock: baseline!.reservedStock ?? reservedStock,
          avgLeadTimeDays: baseline!.avgLeadTimeDays ?? avgLeadTimeDays,
        }
      : null;

    const statusPool = [
      { key: "Available", label: "Available", count: availableUnits, color: "#27AE60" },
      { key: "Reserved", label: "Reserved", count: reservedStock, color: "#6C5CE7" },
      { key: "In Transit", label: "In Transit", count: inTransit, color: "#2980B9" },
      { key: "Damaged", label: "Damaged", count: damaged, color: "#E74C3C" },
      { key: "Quarantine", label: "Quarantine", count: quarantine, color: "#F39C12" },
      { key: "Out of Stock", label: "Out of Stock", count: outOfStock, color: "#95A5A6" },
    ];
    const statusTotal = statusPool.reduce((s, x) => s + x.count, 0) || 1;
    const statusSegments = statusPool.map((s) => ({
      ...s,
      pct: round1((s.count / statusTotal) * 100),
    }));

    const chartSeries = demand.map((d) => ({
      day:
        d.dayOffset === 0
          ? "Today"
          : d.dayOffset > 0
            ? `+${d.dayOffset}d`
            : `${d.dayOffset}d`,
      dateKey: d.dateKey,
      historical: d.historical,
      forecast: d.forecast,
      isToday: d.dayOffset === 0,
    }));

    const future = demand.filter((d) => d.dayOffset > 0 && d.forecast != null);
    const predictedDemand14 = future
      .filter((d) => d.dayOffset <= 14)
      .reduce((s, d) => s + (d.forecast || 0), 0);
    const predictedDemand7 = future
      .filter((d) => d.dayOffset <= 7)
      .reduce((s, d) => s + (d.forecast || 0), 0);
    const predictedDemand30 = future.reduce(
      (s, d) => s + (d.forecast || 0),
      0,
    );

    const past7 = demand
      .filter((d) => d.dayOffset < 0 && d.dayOffset >= -7)
      .reduce((s, d) => s + (d.historical || 0), 0);

    const suggestedReorderQty = products
      .filter((p) => (p.stockQty || 0) <= (p.reorderPoint || 0))
      .reduce(
        (s, p) =>
          s + Math.max(0, (p.reorderPoint || 0) * 2 - (p.stockQty || 0)),
        0,
      );

    const predictedStockouts = products.filter((p) => {
      const avail = Math.max(0, (p.stockQty || 0) - (p.reservedQty || 0));
      return avail <= (p.reorderPoint || 0) || p.stockStatus === "Out of Stock";
    }).length;

    const peakSlice = future
      .filter((d) => d.dayOffset <= 14)
      .sort((a, b) => (b.forecast || 0) - (a.forecast || 0))
      .slice(0, 3);
    let peakDemandLabel = "—";
    let peakDemandPct = 0;
    if (peakSlice.length) {
      const avgPast =
        past7 / 7 ||
        demand
          .filter((d) => d.dayOffset < 0)
          .reduce((s, d) => s + (d.historical || 0), 0) /
          Math.max(
            1,
            demand.filter((d) => d.dayOffset < 0).length,
          );
      const peakVal = peakSlice[0].forecast || 0;
      peakDemandPct = percentage(peakVal, avgPast);
      const dates = peakSlice
        .map((d) => {
          const dt = new Date(d.dateKey);
          return Number.isNaN(dt.getTime())
            ? d.dateKey
            : dt.toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
              });
        })
        .slice(0, 2);
      peakDemandLabel =
        dates.length >= 2 ? `${dates[0]}–${dates[1]}` : dates[0] || "Peak";
    }

    const deadStock = products.filter(
      (p) => (p.daysLeft || 0) > 90 && (p.stockQty || 0) > 0,
    ).length;
    const excessStock = products.filter(
      (p) => p.stockStatus === "Overstock",
    ).length;
    const leadDelta = prior
      ? round1(avgLeadTimeDays - prior.avgLeadTimeDays)
      : 0;

    const scooterDemandBoost = Math.max(
      8,
      Math.round(
        peakDemandPct ||
          percentage(predictedDemand14, Math.max(1, past7 * 2)),
      ),
    );

    const anomalySku = products.find(
      (p) => Math.abs((p.inTransitQty || 0) - (p.reservedQty || 0)) >= 10,
    );

    const insights: Array<{
      id: string;
      tone: "success" | "info" | "warning" | "danger";
      title: string;
      detail: string;
    }> = [
      {
        id: "reorder",
        tone: "danger",
        title: "Reorder Now",
        detail: `${predictedStockouts} SKUs at or below reorder point`,
      },
      {
        id: "excess",
        tone: "warning",
        title: "Excess Stock",
        detail: `${excessStock || overstock} SKUs marked overstock`,
      },
      {
        id: "dead",
        tone: "info",
        title: "Dead Stock",
        detail: `${deadStock} SKUs with extended cover estimate`,
      },
      {
        id: "seasonal",
        tone: "success",
        title: "Catalog Health",
        detail: `${totalSkus} live products · ${availableUnits} units on hand`,
      },
      {
        id: "lead",
        tone: "info",
        title: "Supplier Lead Time",
        detail: `Avg. ${avgLeadTimeDays} days${
          prior
            ? ` (${leadDelta <= 0 ? "↓" : "↑"} ${Math.abs(leadDelta)} day vs last period)`
            : ""
        }`,
      },
    ];

    if (anomalySku) {
      insights.push({
        id: "anomaly",
        tone: "danger",
        title: "Anomaly Detected",
        detail: `Unusual stock movement for SKU ${anomalySku.sku}`,
      });
    }

    const featured =
      products.find((p) => p.isFeatured) ||
      products.find((p) => p.stockStatus === "In Stock") ||
      products[0] ||
      null;

    let journey = journeySteps.map((s) => ({
      key: s.key,
      label: s.label,
      detail: s.detail || "",
      status: s.status,
      icon: s.icon,
    }));

    if (!journey.length) {
      journey = [
        {
          key: "po",
          label: "Purchase Order",
          detail: reorderNeeded
            ? `${reorderNeeded} SKUs need reorder`
            : "No open reorder queue",
          status: "done",
          icon: "check",
        },
        {
          key: "delivered",
          label: "In Catalog",
          detail: `${totalSkus} products`,
          status: "done",
          icon: "check",
        },
        {
          key: "return",
          label: "Return / Service",
          detail: "-",
          status: "pending",
          icon: "return",
        },
      ];
    } else if (featured) {
      journey = journey.map((step) => {
        if (step.key === "bin") {
          return { ...step, detail: featured.binLocation || step.detail };
        }
        if (step.key === "reserved") {
          return {
            ...step,
            detail: `${featured.reservedQty || 0} units`,
          };
        }
        if (step.key === "qc") {
          return {
            ...step,
            detail:
              (featured.quarantineQty || 0) > 0 ? "In QC" : step.detail || "Passed",
          };
        }
        if (step.key === "transit" && featured.inTransitQty > 0) {
          return {
            ...step,
            detail: step.detail || `${featured.leadTimeDays || 2} days`,
          };
        }
        return step;
      });
    }

    const warehouseNamesFromProducts = Array.from(
      new Set(products.map((p) => p.warehouse).filter(Boolean)),
    );

    const warehouseRows =
      warehouses.length > 0
        ? warehouses.map((w) => ({
            name: w.name,
            code:
              w.code ||
              INV_WAREHOUSE_CODES[w.name] ||
              w.name.slice(0, 2).toUpperCase(),
            skuCount: w.skuCount,
            stockOnHand: w.stockOnHand ?? 0,
            capacityPct: w.capacityPct,
          }))
        : (warehouseNamesFromProducts.length
            ? warehouseNamesFromProducts
            : [...INV_WAREHOUSES]
          ).map((name) => {
            const list = products.filter((p) => p.warehouse === name);
            const soh = list.reduce((s, p) => s + (p.stockQty || 0), 0);
            return {
              name,
              code: INV_WAREHOUSE_CODES[name] || name.slice(0, 2).toUpperCase(),
              skuCount: list.length,
              stockOnHand: soh,
              capacityPct:
                stockOnHand > 0
                  ? Math.min(100, Math.round((soh / stockOnHand) * 100))
                  : 0,
            };
          });

    const selectedProduct = featured
      ? {
          id: String(featured._id),
          sku: featured.sku,
          name: featured.name,
          status: featured.stockStatus,
          warehouse: featured.warehouse,
          warehouseCode:
            INV_WAREHOUSE_CODES[featured.warehouse] ||
            featured.warehouse.slice(0, 2).toUpperCase(),
          binLocation: featured.binLocation || "—",
          barcode: featured.barcode || "",
          serialNo: featured.serialNo || "",
          batchCode: featured.batchCode || "",
          lastScanAt: featured.lastScanAt || null,
          imageEmoji: featured.imageEmoji || "🛵",
          stockQty: featured.stockQty || 0,
        }
      : null;

    res.json({
      kpis: {
        totalSkus,
        totalSkusGrowthPct: prior
          ? percentage(totalSkus, prior.totalSkus)
          : null,
        stockOnHand,
        stockOnHandGrowthPct: prior
          ? percentage(stockOnHand, prior.stockOnHand)
          : null,
        inventoryValue,
        inventoryValueGrowthPct: prior
          ? percentage(inventoryValue, prior.inventoryValue)
          : null,
        lowStock,
        lowStockGrowthPct: prior ? percentage(lowStock, prior.lowStock) : null,
        outOfStock,
        outOfStockGrowthPct: prior
          ? percentage(outOfStock, prior.outOfStock)
          : null,
        inTransit,
        inTransitGrowthPct: prior
          ? percentage(inTransit, prior.inTransit)
          : null,
        reservedStock,
        reservedStockGrowthPct: prior
          ? percentage(reservedStock, prior.reservedStock)
          : null,
      },
      chartSeries,
      forecastInsights: {
        predictedDemand7,
        predictedDemand14,
        predictedDemand30,
        predictedStockouts,
        suggestedReorderQty,
        past7Demand: past7,
        demandGrowthPct: percentage(predictedDemand7, past7),
        peakDemandLabel,
        peakDemandPct,
      },
      inventoryStatus: {
        totalSkus,
        segments: statusSegments,
      },
      warehouses: warehouseRows,
      journey,
      insights,
      selectedProduct,
      recentMovements: movements.map((m) => ({
        id: String(m._id),
        timeLabel: m.timeLabel,
        reference: m.reference,
        activity: m.activity,
        qty: m.qty,
        userName: m.userName,
        occurredAt: m.occurredAt,
      })),
      meta: {
        productsTotal: totalSkus,
        availableUnits,
        avgLeadTimeDays,
        source: "products",
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Inventory management summary failed" });
  }
};

export const getInventoryManagementProducts = async (
  req: Request,
  res: Response,
) => {
  try {
    const {
      page = "1",
      limit = "10",
      search = "",
      status = "all",
      warehouse = "all",
      category = "all",
      aiFilter = "all",
    } = req.query as Record<string, string>;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const limitNumber = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

    let rows = await loadLiveInventoryRows();

    if (status && status.toLowerCase() !== "all") {
      rows = rows.filter(
        (p) => p.stockStatus.toLowerCase() === status.toLowerCase(),
      );
    }
    if (warehouse && warehouse.toLowerCase() !== "all") {
      rows = rows.filter(
        (p) => p.warehouse.toLowerCase() === warehouse.toLowerCase(),
      );
    }
    if (category && category.toLowerCase() !== "all") {
      rows = rows.filter(
        (p) => p.category.toLowerCase() === category.toLowerCase(),
      );
    }
    if (aiFilter && aiFilter.toLowerCase() !== "all") {
      if (aiFilter === "reorder") {
        rows = rows.filter((p) => (p.stockQty || 0) <= (p.reorderPoint || 0));
      } else if (aiFilter === "excess") {
        rows = rows.filter((p) => p.stockStatus === "Overstock");
      } else if (aiFilter === "dead") {
        rows = rows.filter((p) => (p.daysLeft || 0) > 90 && (p.stockQty || 0) > 0);
      }
    }
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (p) =>
          p.sku.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.binLocation || "").toLowerCase().includes(q) ||
          (p.barcode || "").toLowerCase().includes(q),
      );
    }

    rows.sort((a, b) => a.sku.localeCompare(b.sku));
    const total = rows.length;
    const skip = (pageNumber - 1) * limitNumber;
    const pageRows = rows.slice(skip, skip + limitNumber);

    const warehouses = Array.from(
      new Set(rows.map((p) => p.warehouse).filter(Boolean)),
    ).sort();
    const categories = Array.from(
      new Set(rows.map((p) => p.category).filter(Boolean)),
    ).sort();

    res.json({
      success: true,
      data: pageRows.map(mapProduct),
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        total,
        totalPages: Math.ceil(total / limitNumber) || 1,
      },
      filters: {
        warehouses: warehouses.length ? warehouses : [...INV_WAREHOUSES],
        categories: categories.length
          ? categories
          : [
              "Mobility Scooters",
              "Batteries",
              "Parts",
              "Accessories",
              "Chargers",
              "Covers",
            ],
        statuses: INV_STOCK_STATUSES,
        aiFilters: ["reorder", "excess", "dead"],
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch inventory products",
    });
  }
};
