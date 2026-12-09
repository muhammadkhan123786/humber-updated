import { Router } from "express";
import {
  getInventoryManagementProducts,
  getInventoryManagementSummary,
} from "../../controllers/inventory/inventory.mgmt.controller";

const inventoryManagementRouter = Router();

inventoryManagementRouter.get("/summary", getInventoryManagementSummary);
inventoryManagementRouter.get("/products", getInventoryManagementProducts);

export default inventoryManagementRouter;
