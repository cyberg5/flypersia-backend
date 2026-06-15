import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, Index
} from "typeorm";

export enum FlightType {
  SYSTEM = "system",
  CHARTER = "charter"
}

export enum CabinClass {
  ECONOMY = "economy",
  BUSINESS = "business",
  FIRST = "first"
}

export enum PurchaseType {
  DIRECT = "direct",
  AFFILIATE = "affiliate"
}

@Entity("flights")
@Index(["origin", "destination", "departureDate"])
@Index(["departureDate"])
export class Flight {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ length: 20 })
  flightNumber!: string;

  @Column({ length: 100 })
  airlineName!: string;

  @Column({ length: 10 })
  airlineCode!: string;

  @Column({ nullable: true, length: 500 })
  airlineLogo?: string;

  @Column({ length: 5 })
  origin!: string; // IATA code: THR, MHD, ...

  @Column({ length: 100 })
  originCity!: string;

  @Column({ length: 5 })
  destination!: string;

  @Column({ length: 100 })
  destinationCity!: string;

  @Column({ type: "timestamp" })
  departureDate!: Date;

  @Column({ length: 5 })
  departureTime!: string; // "14:30"

  @Column({ type: "timestamp" })
  arrivalDate!: Date;

  @Column({ length: 5 })
  arrivalTime!: string;

  @Column({ length: 20 })
  duration!: string; // "2h 15m"

  @Column({ nullable: true, length: 50 })
  aircraftType?: string;

  @Column({ type: "bigint" })
  basePrice!: number; // قیمت پایه ریالی

  @Column({ type: "bigint" })
  displayPrice!: number; // قیمت + مارکاپ

  @Column({ type: "int", default: 0 })
  remainingSeats!: number;

  @Column({ type: "int", default: 20 })
  baggageAllowance!: number; // kg

  @Column({ type: "enum", enum: CabinClass, default: CabinClass.ECONOMY })
  cabinClass!: CabinClass;

  @Column({ type: "enum", enum: FlightType, default: FlightType.SYSTEM })
  flightType!: FlightType;

  @Column({ type: "enum", enum: PurchaseType, default: PurchaseType.DIRECT })
  purchaseType!: PurchaseType;

  @Column({ nullable: true, length: 1000 })
  affiliateUrl?: string;

  @Column({ length: 50 })
  source!: string; // alibaba, sepehr360, ...

  @Column({ nullable: true, type: "jsonb" })
  rawData?: any;

  @Column({ default: true })
  isAvailable!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
