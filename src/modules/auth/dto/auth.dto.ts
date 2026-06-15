export interface RegisterDTO {
  fullNameFa: string;
  fullNameEn: string;
  mobile: string;
  nationalCode: string;
  email?: string;
  password: string;
}

export interface LoginDTO {
  mobile: string;
  password: string;
}

export interface VerifyOtpDTO {
  mobile: string;
  otpCode: string;
}

export interface SendOtpDTO {
  mobile: string;
}
