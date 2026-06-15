import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn
} from "typeorm";
import { Booking } from "./Booking";

export enum PaymentStatus {
  INITIATED = "initiated",
  PENDING = "pending",
  SUCCESS = "success",
  FAILED = "failed",
  REFUNDED = "refunded"
}

export enum PaymentGateway {
  ZARINPAL = "zarinpal",
  SAMAN = "saman",
  SADAD = "sadad"
}

@Entity("payments")
export class Payment {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @ManyToOne(() => Booking, (booking) => booking.payments)
  @JoinColumn({ name: "bookingId" })
  booking!: Booking;

  @Column()
  bookingId!: string;

  @Column({ type: "bigint" })
  amount!: number;

  @Column({ type: "enum", enum: PaymentGateway })
  gateway!: PaymentGateway;

  @Column({ type: "enum", enum: PaymentStatus, default: PaymentStatus.INITIATED })
  status!: PaymentStatus;

  @Column({ nullable: true, length: 100 })
  authority?: string;

  @Column({ nullable: true, length: 100 })
  refId?: string;

  @Column({ nullable: true, length: 50 })
  cardNumber?: string;

  @Column({ nullable: true, type: "jsonb" })
  gatewayResponse?: any;

  @CreateDateColumn()
  createdAt!: Date;
}
