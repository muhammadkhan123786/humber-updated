import { Router } from "express";
import {
  createSalesManagementOrder,
  getSalesManagementOrders,
  getSalesManagementSummary,
  updateSalesManagementOrder,
} from "../../controllers/sales-management/sales.mgmt.controller";

const salesManagementRouter = Router();

salesManagementRouter.get("/summary", getSalesManagementSummary);
salesManagementRouter.get("/orders", getSalesManagementOrders);
salesManagementRouter.post("/orders", createSalesManagementOrder);
salesManagementRouter.put("/orders/:id", updateSalesManagementOrder);

export default salesManagementRouter;
