import { Router } from "express";
import { PaymentController } from "../controller/payment.controller";
import { authMiddleware } from "../../../middlewares/auth.middleware";

const router = Router();

router.post("/initiate", authMiddleware, PaymentController.initiate);
router.get("/verify", PaymentController.verify); // Callback از درگاه

export default router;
