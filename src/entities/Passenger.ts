import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn
} from "typeorm";
import { Booking } from "./Booking";

export enum PassengerType {
  ADULT = "adult",
  CHILD = "child",
  INFANT = "infant"
}

export enum Gender {
  MALE = "male",
  FEMALE = "female"
}

@Entity("passengers")
export class Passenger {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ length: 100 })
  firstNameFa!: string;

  @Column({ length: 100 })
  lastNameFa!: string;

  @Column({ length: 100 })
  firstNameEn!: string;

  @Column({ length: 100 })
  lastNameEn!: string;

  @Column({ length: 10 })
  nationalCode!: string;

  @Column({ nullable: true, length: 20 })
  passportNumber?: string;

  @Column({ nullable: true, type: "date" })
  passportExpiry?: Date;

  @Column({ type: "date" })
  birthDate!: Date;

  @Column({ type: "enum", enum: Gender })
  gender!: Gender;

  @Column({ type: "enum", enum: PassengerType })
  passengerType!: PassengerType;

  @Column({ nullable: true, length: 15 })
  mobile?: string;

  @ManyToOne(() => Booking, (booking) => booking.passengers)
  @JoinColumn({ name: "bookingId" })
  booking!: Booking;

  @Column()
  bookingId!: string;
}
