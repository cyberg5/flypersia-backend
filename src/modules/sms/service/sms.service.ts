import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

export class SmsService {
  private static apiKey = process.env.KAVENEGAR_API_KEY;
  private static baseUrl = `https://api.kavenegar.com/v1/${process.env.KAVENEGAR_API_KEY}`;

  static async sendOtp(mobile: string, code: string): Promise<boolean> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/verify/lookup.json`, {
          params: {
            receptor: mobile,
            token: code,
            template: "flypersia-otp"
          }
        }
      );
      return response.data.return.status === 200;
    } catch (error) {
      console.error("❌ SMS OTP Error:", error);
      return false;
    }
  }

  static async sendBookingConfirmation(mobile: string, bookingCode: string, pnr: string): Promise<boolean> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/verify/lookup.json`, {
          params: {
            receptor: mobile,
            token: bookingCode,
            token2: pnr,
            template: "flypersia-booking"
          }
        }
      );
      return response.data.return.status === 200;
    } catch (error) {
      console.error("❌ SMS Booking Error:", error);
      return false;
    }
  }

  static async sendTicket(mobile: string, message: string): Promise<boolean> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/sms/send.json`, {
          params: {
            receptor: mobile,
            sender: "10008663",
            message
          }
        }
      );
      return response.data.return.status === 200;
    } catch (error) {
      console.error("❌ SMS Ticket Error:", error);
      return false;
    }
  }
}
