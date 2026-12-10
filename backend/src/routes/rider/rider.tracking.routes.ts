import { Router } from "express";
import {
  getMyRiderLocationStatus,
  postMyRiderLocation,
} from "../../controllers/rider/rider.tracking.controller";

const riderTrackingRouter = Router();

riderTrackingRouter.get("/me/status", getMyRiderLocationStatus);
riderTrackingRouter.post("/me/location", postMyRiderLocation);

export default riderTrackingRouter;
