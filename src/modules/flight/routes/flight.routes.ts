import { Router } from "express";
import { FlightController } from "../controller/flight.controller";
import { rateLimiter } from "../../../middlewares/rateLimiter.middleware";

const router = Router();

router.post("/search", rateLimiter(30, 60), FlightController.search);
router.get("/popular-routes", FlightController.popularRoutes);
router.get("/:id", FlightController.getById);

export default router;
