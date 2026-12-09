import { Router } from "express";
import {
  getSalesManagementOrders,
  getSalesManagementSummary,
  updateSalesManagementOrder,
} from "../../controllers/sales-management/sales.mgmt.controller";

const salesManagementRouter = Router();

salesManagementRouter.get("/summary", getSalesManagementSummary);
salesManagementRouter.get("/orders", getSalesManagementOrders);
salesManagementRouter.put("/orders/:id", updateSalesManagementOrder);

export default salesManagementRouter;
