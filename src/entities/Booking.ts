import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, ManyToOne, OneToMany, JoinColumn
} from "typeorm";
import { User } from "./User";
import { Flight } from "./Flight";
import { Passenger } from "./Passenger";
import { Payment } from "./Payment";

export enum BookingStatus {
  PENDING = "pending",
  PAYMENT_PENDING = "payment_pending",
  CONFIRMED = "confirmed",
  TICKET_ISSUED = "ticket_issued",
  CANCELLED = "cancelled",
  REFUNDED = "refunded"
}

@Entity("bookings")
export class Booking {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ unique: true, length: 20 })
  bookingCode!: string;

  @ManyToOne(() => User, (user) => user.bookings)
  @JoinColumn({ name: "userId" })
  user!: User;

  @Column()
  userId!: string;

  @ManyToOne(() => Flight)
  @JoinColumn({ name: "flightId" })
  flight!: Flight;

  @Column()
  flightId!: string;

  @Column({ nullable: true })
  returnFlightId?: string;

  @Column({ type: "bigint" })
  totalBasePrice!: number;

  @Column({ type: "bigint" })
  totalMarkup!: number;

  @Column({ type: "bigint" })
  totalPrice!: number;

  @Column({ type: "int" })
  adultCount!: number;

  @Column({ type: "int", default: 0 })
  childCount!: number;

  @Column({ type: "int", default: 0 })
  infantCount!: number;

  @Column({ type: "enum", enum: BookingStatus, default: BookingStatus.PENDING })
  status!: BookingStatus;

  @Column({ nullable: true, length: 20 })
  pnrCode?: string;

  @Column({ nullable: true, length: 500 })
  ticketPdfUrl?: string;

  @Column({ nullable: true, length: 15 })
  contactMobile?: string;

  @Column({ nullable: true, length: 200 })
  contactEmail?: string;

  @OneToMany(() => Passenger, (passenger) => passenger.booking, { cascade: true })
  passengers!: Passenger[];

  @OneToMany(() => Payment, (payment) => payment.booking)
  payments!: Payment[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
