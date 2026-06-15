import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  UpdateDateColumn, OneToMany
} from "typeorm";
import { Booking } from "./Booking";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ length: 100 })
  fullNameFa!: string;

  @Column({ length: 100 })
  fullNameEn!: string;

  @Column({ unique: true, length: 11 })
  mobile!: string;

  @Column({ unique: true, length: 10 })
  nationalCode!: string;

  @Column({ nullable: true, length: 200 })
  email?: string;

  @Column({ length: 255 })
  passwordHash!: string;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ default: false })
  isVerified!: boolean;

  @Column({ nullable: true, length: 6 })
  otpCode?: string;

  @Column({ nullable: true, type: "timestamp" })
  otpExpiresAt?: Date;

  @OneToMany(() => Booking, (booking) => booking.user)
  bookings!: Booking[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
