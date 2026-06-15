export interface SearchFlightDTO {
  origin: string;        // IATA code
  destination: string;
  departureDate: string; // شمسی: "1403/04/15" یا میلادی: "2024-07-05"
  returnDate?: string;
  adultCount: number;
  childCount?: number;
  infantCount?: number;
  cabinClass?: "economy" | "business" | "first";
  flightType?: "system" | "charter" | "all";
  sortBy?: "cheapest" | "fastest" | "earliest";
  isJalali?: boolean;
}
