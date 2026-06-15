import { Router } from "express";
import { BookingController } from "../controller/booking.controller";
import { authMiddleware } from "../../../middlewares/auth.middleware";

const router = Router();

router.post("/", authMiddleware, BookingController.create);
router.get("/my-bookings", authMiddleware, BookingController.myBookings);
router.get("/:code", BookingController.getByCode);

export default router;
