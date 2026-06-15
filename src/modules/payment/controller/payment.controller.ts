import { Request, Response } from "express";
import { PaymentService } from "../service/payment.service";

export class PaymentController {
  static async initiate(req: Request, res: Response): Promise<void> {
    try {
      const { bookingId } = req.body;
      const result = await PaymentService.initiatePayment(bookingId);
      res.status(200).json({ success: true, data: result });
    } catch (error: any) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  static async verify(req: Request, res: Response): Promise<void> {
    try {
      const { Authority, Status } = req.query;
      const result = await PaymentService.verifyPayment(
        Authority as string,
        Status as string
      );

      if (result.success) {
        // ریدایرکت به صفحه موفقیت در اپ
        res.redirect(`flypersia://payment/success?bookingCode=${result.booking?.bookingCode}&refId=${result.refId}`);
      } else {
        res.redirect("flypersia://payment/failed");
      }
    } catch (error: any) {
      res.redirect("flypersia://payment/failed");
    }
  }
}
