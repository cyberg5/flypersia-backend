import { Router } from "express";
import { AuthController } from "../controller/auth.controller";
import { authMiddleware } from "../../../middlewares/auth.middleware";

const router = Router();

router.post("/register", AuthController.register);
router.post("/login", AuthController.login);
router.post("/verify-otp", AuthController.verifyOtp);
router.get("/profile", authMiddleware, AuthController.getProfile);

export default router;
