import { Request, Response } from "express";
import {
  SalesInventoryAlert,
  SalesMgmtOrder,
} from "../../models/sales-models/sales.mgmt.order.models";
import { ProductModal } from "../../models/product.models";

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

function money(n: number) {
  return Math.round(n * 100) / 100;
}

function mapOrder(o: any) {
  return {
    id: String(o._id),
    orderNumber: o.orderNumber,
    orderDate: o.orderDate,
    source: o.source,
    customerName: o.customerName,
    customerEmail: o.customerEmail,
    customerPhone: o.customerPhone,
    shippingAddress: {
      line1: o.addressLine1,
      line2: o.addressLine2,
      city: o.city,
      postcode: o.postcode,
      country: o.country,
    },
    items: o.items || [],
    itemsCount: o.itemsCount ?? (o.items || []).reduce((s: number, i: any) => s + i.quantity, 0),
    totalAmount: o.totalAmount,
    paymentStatus: o.paymentStatus,
    fulfillmentStatus: o.fulfillmentStatus,
    driver: o.driverName || null,
    trackingNumber: o.trackingNumber || null,
    aiRiskScore: o.aiRiskScore ?? 0,
    aiRiskLabel: o.aiRiskLabel || "Low",
    status: String(o.fulfillmentStatus || "").toLowerCase(),
  };
}

export const getSalesManagementSummary = async (req: Request, res: Response) => {
  try {
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = addDays(todayStart, 1);
    const yesterdayStart = addDays(todayStart, -1);
    const last7Start = addDays(todayStart, -6);
    const prev7Start = addDays(todayStart, -13);
    const prev7End = addDays(todayStart, -6);
    const next7End = addDays(todayStart, 7);
    const next14End = addDays(todayStart, 14);

    const orders = await SalesMgmtOrder.find({ isDeleted: false }).lean();
    let alerts = await SalesInventoryAlert.find({
      isDeleted: false,
      isActive: true,
    })
      .sort({ unitsLeft: 1 })
      .lean();

    // Live catalog fallback: build stock alerts from real products when seed alerts are empty.
    if (!alerts.length) {
      const products = await ProductModal.find({ isDeleted: { $ne: true } })
        .select("productName sku attributes")
        .lean();
      alerts = products
        .map((p: any) => {
          const attrs = Array.isArray(p.attributes) ? p.attributes : [];
          const qty = attrs.reduce(
            (s: number, a: any) => s + Number(a?.stock?.stockQuantity || 0),
            0,
          );
          const reorder = Number(attrs[0]?.stock?.reorderPoint || 0);
          const leadDays = Number(attrs[0]?.stock?.leadTimeDays || 0);
          const status = String(attrs[0]?.stock?.stockStatus || "").toLowerCase();
          const isLow =
            qty <= 0 ||
            status.includes("low") ||
            status.includes("out") ||
            (reorder > 0 && qty <= reorder);
          if (!isLow) return null;
          return {
            _id: p._id,
            name: p.productName || p.sku || "Product",
            sku: p.sku || attrs[0]?.sku || "",
            unitsLeft: qty,
            leadDays,
            isActive: true,
            isDeleted: false,
          };
        })
        .filter(Boolean)
        .sort((a: any, b: any) => a.unitsLeft - b.unitsLeft)
        .slice(0, 12) as any[];
    }

    const inRange = (d: Date, start: Date, end: Date) => d >= start && d < end;

    const last7 = orders.filter((o) =>
      inRange(new Date(o.orderDate), last7Start, todayEnd),
    );
    const prev7 = orders.filter((o) =>
      inRange(new Date(o.orderDate), prev7Start, prev7End),
    );
    const today = orders.filter((o) =>
      inRange(new Date(o.orderDate), todayStart, todayEnd),
    );
    const yesterday = orders.filter((o) =>
      inRange(new Date(o.orderDate), yesterdayStart, todayStart),
    );

    const sum = (list: typeof orders) =>
      list.reduce((s, o) => s + (o.totalAmount || 0), 0);

    const totalSales = money(sum(last7));
    const totalSalesPrev = money(sum(prev7));

    const ordersToday = today.length;
    const ordersYesterday = yesterday.length;

    const pending = orders.filter((o) => o.fulfillmentStatus === "Pending").length;
    const pendingYesterday = yesterday.filter(
      (o) => o.fulfillmentStatus === "Pending",
    ).length;

    const ready = orders.filter(
      (o) => o.fulfillmentStatus === "Packed" || o.fulfillmentStatus === "Processing",
    ).length;
    const readyYesterday = yesterday.filter(
      (o) => o.fulfillmentStatus === "Packed" || o.fulfillmentStatus === "Processing",
    ).length;

    const returned = orders.filter((o) => o.fulfillmentStatus === "Returned").length;
    const returnedYesterday = yesterday.filter(
      (o) => o.fulfillmentStatus === "Returned",
    ).length;

    // Forecast next 7/14 from scheduled future-dated orders, else trend from last 7
    const next7Orders = orders.filter((o) =>
      inRange(new Date(o.orderDate), todayStart, next7End),
    );
    const next14Orders = orders.filter((o) =>
      inRange(new Date(o.orderDate), todayStart, next14End),
    );

    const revenueForecast7 = money(sum(next7Orders));
    const revenueForecast14 = money(sum(next14Orders));
    const forecastPrev7 = totalSalesPrev;
    const forecast14Prev = money(sum(prev7) * 2);

    // Chart series from real orderDate buckets only (past + future seeded orders)
    const chartSeries = [];
    for (let i = -9; i <= 11; i++) {
      const day = addDays(todayStart, i);
      const dayEnd = addDays(day, 1);
      const dayOrders = orders.filter((o) =>
        inRange(new Date(o.orderDate), day, dayEnd),
      );
      const label = `${day.getDate()} ${day.toLocaleString("en-GB", { month: "short" })}`;
      const dayTotal = money(sum(dayOrders));
      if (i < 0) {
        chartSeries.push({
          day: label,
          dateKey: day.toISOString().slice(0, 10),
          historical: dayTotal,
          forecast: null,
          isToday: false,
        });
      } else if (i === 0) {
        chartSeries.push({
          day: label,
          dateKey: day.toISOString().slice(0, 10),
          historical: dayTotal,
          forecast: dayTotal,
          isToday: true,
        });
      } else {
        chartSeries.push({
          day: label,
          dateKey: day.toISOString().slice(0, 10),
          historical: null,
          forecast: dayTotal,
          isToday: false,
        });
      }
    }

    // Channel performance
    const channels: Array<"ebay" | "amazon" | "website" | "store"> = [
      "ebay",
      "amazon",
      "website",
      "store",
    ];
    const channelPerformance = channels.map((source) => {
      const channelOrders = last7.filter((o) => o.source === source);
      const prevChannel = prev7.filter((o) => o.source === source);
      const amount = money(sum(channelOrders));
      const prevAmount = money(sum(prevChannel));
      const sparkline = [];
      for (let i = -6; i <= 0; i++) {
        const day = addDays(todayStart, i);
        const dayEnd = addDays(day, 1);
        sparkline.push(
          money(
            sum(
              channelOrders.filter((o) =>
                inRange(new Date(o.orderDate), day, dayEnd),
              ),
            ),
          ),
        );
      }
      return {
        source,
        label:
          source === "ebay"
            ? "eBay"
            : source === "amazon"
              ? "Amazon"
              : source === "website"
                ? "Website"
                : "In-Store",
        orders: channelOrders.length,
        revenue: amount,
        sharePct:
          totalSales > 0 ? Math.round((amount / totalSales) * 1000) / 10 : 0,
        growthPct: percentage(amount, prevAmount),
        sparkline,
      };
    });

    // Product demand for insights
    const productCounts: Record<string, number> = {};
    last7.forEach((o) => {
      (o.items || []).forEach((item: any) => {
        productCounts[item.name] =
          (productCounts[item.name] || 0) + (item.quantity || 0);
      });
    });
    const topProduct =
      Object.entries(productCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    const criticalAlert = alerts.find((a) => a.unitsLeft <= 5) || alerts[0];

    const highDelayOrders = orders.filter(
      (o) =>
        o.aiRiskLabel?.toLowerCase().includes("delay") ||
        (o.aiRiskScore >= 35 &&
          ["Pending", "Processing", "Packed"].includes(o.fulfillmentStatus)),
    );

    const recommendations: string[] = [];
    if (criticalAlert) {
      recommendations.push(`Reorder ${criticalAlert.name} now`);
    }
    if (topProduct) {
      recommendations.push(`Prioritize promotion for ${topProduct}`);
    }
    if (highDelayOrders.length) {
      recommendations.push(
        `Follow up on ${highDelayOrders.length} order${highDelayOrders.length > 1 ? "s" : ""} with high delay risk`,
      );
    }

    const inventoryAlerts = alerts.map((a) => ({
      id: String(a._id),
      name: a.name,
      sku: a.sku,
      unitsLeft: a.unitsLeft,
      leadDays: a.leadDays,
      level: a.unitsLeft <= 5 ? "Critical" : "Low",
    }));

    res.json({
      kpis: {
        totalSales,
        totalSalesGrowthPct: percentage(totalSales, totalSalesPrev),
        ordersToday,
        ordersTodayGrowthPct: percentage(ordersToday, ordersYesterday),
        pendingOrders: pending,
        pendingOrdersGrowthPct: percentage(pending, pendingYesterday),
        readyToShip: ready,
        readyToShipGrowthPct: percentage(ready, readyYesterday),
        returnedOrders: returned,
        returnedOrdersGrowthPct: percentage(returned, returnedYesterday),
        revenueForecast7,
        revenueForecast7GrowthPct: percentage(revenueForecast7, forecastPrev7),
        revenueForecast14,
        revenueForecast14GrowthPct: percentage(
          revenueForecast14,
          forecast14Prev,
        ),
      },
      chartSeries,
      insights: {
        expectedRevenue14: revenueForecast14,
        expectedRevenue14GrowthPct: percentage(
          revenueForecast14,
          forecast14Prev,
        ),
        topProduct,
        stockoutRisk: criticalAlert?.name || null,
        demandSpike:
          revenueForecast7 > 0 && revenueForecast7 > totalSales,
      },
      channelPerformance,
      inventoryAlerts,
      recommendations,
      meta: {
        ordersTotal: orders.length,
        ordersLast7: last7.length,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Sales management summary failed" });
  }
};

export const getSalesManagementOrders = async (req: Request, res: Response) => {
  try {
    const {
      page = "1",
      limit = "20",
      search = "",
      source = "all",
      status = "all",
      days = "",
    } = req.query as Record<string, string>;

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const limitNumber = Math.max(1, parseInt(limit, 10) || 20);
    const skip = (pageNumber - 1) * limitNumber;

    const match: any = { isDeleted: false };
    if (source && source !== "all") match.source = source;
    if (status && status !== "all") {
      // accept lowercase or title case
      const normalized =
        status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
      match.fulfillmentStatus = normalized;
    }
    const daysNumber = parseInt(days, 10);
    if (!Number.isNaN(daysNumber) && daysNumber > 0) {
      const since = new Date();
      since.setHours(0, 0, 0, 0);
      since.setDate(since.getDate() - (daysNumber - 1));
      match.orderDate = { $gte: since };
    }
    if (search) {
      match.$or = [
        { orderNumber: { $regex: search, $options: "i" } },
        { customerName: { $regex: search, $options: "i" } },
        { customerEmail: { $regex: search, $options: "i" } },
        { driverName: { $regex: search, $options: "i" } },
      ];
    }

    const [data, total] = await Promise.all([
      SalesMgmtOrder.find(match)
        .sort({ orderDate: -1 })
        .skip(skip)
        .limit(limitNumber)
        .lean(),
      SalesMgmtOrder.countDocuments(match),
    ]);

    res.json({
      success: true,
      data: data.map(mapOrder),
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
      message: "Failed to fetch sales orders",
    });
  }
};

export const createSalesManagementOrder = async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const items = Array.isArray(body.items) ? body.items : [];
    if (!body.customerName || !body.customerEmail) {
      return res.status(400).json({
        success: false,
        message: "Customer name and email are required",
      });
    }
    if (!items.length) {
      return res.status(400).json({
        success: false,
        message: "At least one order item is required",
      });
    }

    const source = ["ebay", "amazon", "website", "store"].includes(body.source)
      ? body.source
      : "website";
    const paymentStatus = [
      "Paid",
      "Pending",
      "Failed",
      "Refunded",
    ].includes(body.paymentStatus)
      ? body.paymentStatus
      : "Pending";
    const fulfillmentStatus = [
      "Pending",
      "Processing",
      "Packed",
      "Shipped",
      "Delivered",
      "Returned",
    ].includes(body.fulfillmentStatus)
      ? body.fulfillmentStatus
      : "Pending";

    const normalizedItems = items.map((i: any) => ({
      name: String(i.name || "Item"),
      quantity: Math.max(1, Number(i.quantity) || 1),
      price: Math.max(0, Number(i.price) || 0),
    }));
    const itemsCount = normalizedItems.reduce(
      (s: number, i: any) => s + i.quantity,
      0,
    );
    const totalAmount = money(
      normalizedItems.reduce(
        (s: number, i: any) => s + i.quantity * i.price,
        0,
      ),
    );

    const orderNumber =
      body.orderNumber ||
      `ORD-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

    const created = await SalesMgmtOrder.create({
      orderNumber,
      orderDate: body.orderDate ? new Date(body.orderDate) : new Date(),
      source,
      customerName: String(body.customerName).trim(),
      customerEmail: String(body.customerEmail).trim(),
      customerPhone: String(body.customerPhone || "").trim(),
      addressLine1: String(body.addressLine1 || body.shippingAddress?.line1 || "").trim() || "Address pending",
      addressLine2: String(body.addressLine2 || body.shippingAddress?.line2 || "").trim() || undefined,
      city: String(body.city || body.shippingAddress?.city || "").trim() || "Unknown",
      postcode: String(body.postcode || body.shippingAddress?.postcode || "").trim() || "N/A",
      country: String(body.country || body.shippingAddress?.country || "United Kingdom"),
      items: normalizedItems,
      itemsCount,
      totalAmount,
      paymentStatus,
      fulfillmentStatus,
      driverName: body.driverName || body.driver || undefined,
      trackingNumber: body.trackingNumber || undefined,
      aiRiskScore: Number(body.aiRiskScore) || 0,
      aiRiskLabel: body.aiRiskLabel || "Low",
      isActive: true,
      isDeleted: false,
    });

    return res.status(201).json({
      success: true,
      data: mapOrder(created.toObject ? created.toObject() : created),
    });
  } catch (error: any) {
    console.error(error);
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Order number already exists",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Failed to create sales order",
    });
  }
};

export const updateSalesManagementOrder = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const body = req.body || {};
    const update: any = {};
    if (body.fulfillmentStatus) update.fulfillmentStatus = body.fulfillmentStatus;
    if (body.paymentStatus) update.paymentStatus = body.paymentStatus;
    if (body.driverName !== undefined) update.driverName = body.driverName;
    if (body.driver !== undefined) update.driverName = body.driver;
    if (body.trackingNumber !== undefined)
      update.trackingNumber = body.trackingNumber;
    if (body.items) {
      update.items = body.items;
      update.itemsCount = body.items.reduce(
        (s: number, i: any) => s + (i.quantity || 0),
        0,
      );
      update.totalAmount = body.items.reduce(
        (s: number, i: any) => s + (i.quantity || 0) * (i.price || 0),
        0,
      );
    }

    const order = await SalesMgmtOrder.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: update },
      { new: true },
    ).lean();

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    return res.json({ success: true, data: mapOrder(order) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to update sales order",
    });
  }
};
