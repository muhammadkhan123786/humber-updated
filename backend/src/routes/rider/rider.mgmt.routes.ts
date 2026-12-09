import { Router } from "express";
import {
  getRiderManagementRiders,
  getRiderManagementSummary,
} from "../../controllers/rider/rider.mgmt.controller";

const riderManagementRouter = Router();

riderManagementRouter.get("/summary", getRiderManagementSummary);
riderManagementRouter.get("/riders", getRiderManagementRiders);

export default riderManagementRouter;
