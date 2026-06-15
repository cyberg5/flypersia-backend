export interface CreateBookingDTO {
  flightId: string;
  returnFlightId?: string;
  adultCount: number;
  childCount?: number;
  infantCount?: number;
  contactMobile: string;
  contactEmail?: string;
  passengers: PassengerDTO[];
}

export interface PassengerDTO {
  firstNameFa: string;
  lastNameFa: string;
  firstNameEn: string;
  lastNameEn: string;
  nationalCode: string;
  passportNumber?: string;
  passportExpiry?: string;
  birthDate: string;
  gender: "male" | "female";
  passengerType: "adult" | "child" | "infant";
  mobile?: string;
}
