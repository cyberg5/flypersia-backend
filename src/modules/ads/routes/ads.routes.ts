import { Router } from "express";
import { AdsController } from "../controller/ads.controller";

const router = Router();

router.get("/", AdsController.getAds);
router.post("/click/:id", AdsController.trackClick);
router.get("/post-booking/:destinationCity", AdsController.postBookingOffers);

export default router;
