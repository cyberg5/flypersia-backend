import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { Booking } from "../../../entities/Booking";

export class PdfService {
  static async generateTicketPdf(booking: Booking): Promise<string> {
    const dir = path.join(__dirname, "../../../../uploads/tickets");
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const fileName = `ticket_${booking.bookingCode}.pdf`;
    const filePath = path.join(dir, fileName);

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: "A4", margin: 50 });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // هدر
      doc.fontSize(24).text("FlyPersia", { align: "center" });
      doc.moveDown(0.5);
      doc.fontSize(16).text("Electronic Ticket / Itinerary Receipt", { align: "center" });
      doc.moveDown(1);

      // خط جدا کننده
      doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
      doc.moveDown(1);

      // اطلاعات رزرو
      doc.fontSize(12);
      doc.text(`Booking Code: ${booking.bookingCode}`, { continued: false });
      doc.text(`PNR: ${booking.pnrCode || "N/A"}`);
      doc.text(`Status: ${booking.status}`);
      doc.moveDown(0.5);

      // اطلاعات پرواز
      if (booking.flight) {
        doc.fontSize(14).text("Flight Details", { underline: true });
        doc.moveDown(0.3);
        doc.fontSize(11);
        doc.text(`Airline: ${booking.flight.airlineName}`);
        doc.text(`Flight Number: ${booking.flight.flightNumber}`);
        doc.text(`Route: ${booking.flight.originCity} (${booking.flight.origin}) → ${booking.flight.destinationCity} (${booking.flight.destination})`);
        doc.text(`Departure: ${booking.flight.departureTime}`);
        doc.text(`Arrival: ${booking.flight.arrivalTime}`);
        doc.text(`Duration: ${booking.flight.duration}`);
        doc.text(`Aircraft: ${booking.flight.aircraftType || "N/A"}`);
        doc.text(`Class: ${booking.flight.cabinClass}`);
        doc.text(`Baggage: ${booking.flight.baggageAllowance} kg`);
        doc.moveDown(1);
      }

      // اطلاعات مسافران
      if (booking.passengers && booking.passengers.length > 0) {
        doc.fontSize(14).text("Passengers", { underline: true });
        doc.moveDown(0.3);
        doc.fontSize(11);
        booking.passengers.forEach((p, i) => {
          doc.text(`${i + 1}. ${p.firstNameEn} ${p.lastNameEn} (${p.firstNameFa} ${p.lastNameFa})`);
          doc.text(`   Type: ${p.passengerType} | National Code: ${p.nationalCode}`);
          if (p.passportNumber) doc.text(`   Passport: ${p.passportNumber}`);
          doc.moveDown(0.3);
        });
      }

      // قیمت
      doc.moveDown(0.5);
      doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
      doc.moveDown(0.5);
      doc.fontSize(13).text(`Total Price: ${booking.totalPrice.toLocaleString()} Rials`, { align: "right" });

      // فوتر
      doc.moveDown(2);
      doc.fontSize(9).text("This is an electronically generated ticket. No signature required.", { align: "center" });
      doc.text("FlyPersia - Your Trusted Travel Partner", { align: "center" });

      doc.end();

      stream.on("finish", () => resolve(`/uploads/tickets/${fileName}`));
      stream.on("error", reject);
    });
  }
}
