import dotenv from "dotenv";
dotenv.config();

export class MarkupCalculator {
  private static markupPercentage: number = parseFloat(process.env.MARKUP_PERCENTAGE || "5");

  static calculateDisplayPrice(basePrice: number): number {
    const markup = Math.floor(basePrice * (this.markupPercentage / 100));
    return basePrice + markup;
  }

  static getMarkupAmount(basePrice: number): number {
    return Math.floor(basePrice * (this.markupPercentage / 100));
  }

  static setMarkupPercentage(percentage: number): void {
    this.markupPercentage = percentage;
  }

  static getMarkupPercentage(): number {
    return this.markupPercentage;
  }
}
