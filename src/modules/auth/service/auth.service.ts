import { AppDataSource } from "../../../config/database";
import { User } from "../../../entities/User";
import { RegisterDTO, LoginDTO, VerifyOtpDTO } from "../dto/auth.dto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

const userRepo = () => AppDataSource.getRepository(User);

export class AuthService {
  static async register(dto: RegisterDTO): Promise<{ user: Partial<User>; token: string }> {
    const existing = await userRepo().findOne({
      where: [{ mobile: dto.mobile }, { nationalCode: dto.nationalCode }]
    });

    if (existing) {
      throw new Error("کاربری با این شماره موبایل یا کد ملی قبلاً ثبت‌نام کرده است");
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

    const user = userRepo().create({
      fullNameFa: dto.fullNameFa,
      fullNameEn: dto.fullNameEn,
      mobile: dto.mobile,
      nationalCode: dto.nationalCode,
      email: dto.email,
      passwordHash,
      otpCode,
      otpExpiresAt,
      isVerified: false,
    });

    await userRepo().save(user);

    // TODO: ارسال OTP با کاوه‌نگار
    console.log(`📱 OTP for ${dto.mobile}: ${otpCode}`);

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET || "secret",
      { expiresIn: (process.env.JWT_EXPIRATION || "7d") as jwt.SignOptions["expiresIn"] }
    );

    return {
      user: { id: user.id, fullNameFa: user.fullNameFa, mobile: user.mobile },
      token
    };
  }

  static async login(dto: LoginDTO): Promise<{ user: Partial<User>; token: string }> {
    const user = await userRepo().findOne({ where: { mobile: dto.mobile } });
    if (!user) throw new Error("کاربری با این شماره موبایل یافت نشد");
    if (!user.isActive) throw new Error("حساب کاربری غیرفعال شده است");

    const isValidPassword = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValidPassword) throw new Error("رمز عبور اشتباه است");

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET || "secret",
      { expiresIn: (process.env.JWT_EXPIRATION || "7d") as jwt.SignOptions["expiresIn"] }
    );

    return {
      user: { id: user.id, fullNameFa: user.fullNameFa, mobile: user.mobile, isVerified: user.isVerified },
      token
    };
  }

  static async verifyOtp(dto: VerifyOtpDTO): Promise<{ success: boolean }> {
    const user = await userRepo().findOne({ where: { mobile: dto.mobile } });
    if (!user) throw new Error("کاربر یافت نشد");

    if (user.otpCode !== dto.otpCode) throw new Error("کد تأیید اشتباه است");
    if (user.otpExpiresAt && user.otpExpiresAt < new Date()) throw new Error("کد تأیید منقضی شده است");

    user.isVerified = true;
    user.otpCode = undefined;
    user.otpExpiresAt = undefined;
    await userRepo().save(user);

    return { success: true };
  }

  static async getProfile(userId: string): Promise<Partial<User>> {
    const user = await userRepo().findOne({ where: { id: userId } });
    if (!user) throw new Error("کاربر یافت نشد");
    return {
      id: user.id,
      fullNameFa: user.fullNameFa,
      fullNameEn: user.fullNameEn,
      mobile: user.mobile,
      nationalCode: user.nationalCode,
      email: user.email,
      isVerified: user.isVerified,
    };
  }
}
