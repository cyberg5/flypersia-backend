import jalaali from "jalaali-js";

export class JalaliConverter {
  static toJalali(date: Date): { jy: number; jm: number; jd: number; formatted: string } {
    const { jy, jm, jd } = jalaali.toJalaali(date.getFullYear(), date.getMonth() + 1, date.getDate());
    return {
      jy, jm, jd,
      formatted: `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`
    };
  }

  static toGregorian(jy: number, jm: number, jd: number): Date {
    const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd);
    return new Date(gy, gm - 1, gd);
  }

  static parseJalaliString(dateStr: string): Date {
    const parts = dateStr.split("/").map(Number);
    if (parts.length !== 3) throw new Error("فرمت تاریخ شمسی نامعتبر: YYYY/MM/DD");
    return this.toGregorian(parts[0], parts[1], parts[2]);
  }
}
