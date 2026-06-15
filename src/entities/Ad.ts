import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn
} from "typeorm";

export enum AdType {
  BANNER = "banner",
  NATIVE = "native",
  CROSS_SELL = "cross_sell"
}

export enum AdTrigger {
  SEARCH_RESULTS = "search_results",
  POST_BOOKING = "post_booking",
  HOME_PAGE = "home_page"
}

@Entity("ads")
export class Ad {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ length: 200 })
  title!: string;

  @Column({ nullable: true, length: 500 })
  description?: string;

  @Column({ length: 1000 })
  imageUrl!: string;

  @Column({ length: 1000 })
  targetUrl!: string;

  @Column({ nullable: true, length: 100 })
  affiliateCode?: string;

  @Column({ type: "enum", enum: AdType })
  adType!: AdType;

  @Column({ type: "enum", enum: AdTrigger })
  trigger!: AdTrigger;

  @Column({ nullable: true, length: 10 })
  destinationCity?: string; // برای تریگر post_booking

  @Column({ default: true })
  isActive!: boolean;

  @Column({ type: "int", default: 0 })
  impressions!: number;

  @Column({ type: "int", default: 0 })
  clicks!: number;

  @Column({ nullable: true, type: "timestamp" })
  startDate?: Date;

  @Column({ nullable: true, type: "timestamp" })
  endDate?: Date;

  @CreateDateColumn()
  createdAt!: Date;
}
