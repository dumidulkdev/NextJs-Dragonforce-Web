// Shared OTP store for verification
// In production, replace with Redis or database storage

interface OTPData {
  otp: string;
  expires: number;
}

class OTPStore {
  private store = new Map<string, OTPData>();

  set(phone: string, otp: string, expiryMinutes: number = 5): void {
    this.store.set(phone, {
      otp,
      expires: Date.now() + expiryMinutes * 60 * 1000,
    });
  }

  get(phone: string): OTPData | undefined {
    return this.store.get(phone);
  }

  delete(phone: string): void {
    this.store.delete(phone);
  }

  verify(phone: string, otp: string): { valid: boolean; error?: string } {
    const storedData = this.store.get(phone);

    if (!storedData) {
      return { valid: false, error: "OTP not found. Please request a new one." };
    }

    if (Date.now() > storedData.expires) {
      this.store.delete(phone);
      return { valid: false, error: "OTP expired. Please request a new one." };
    }

    if (storedData.otp !== otp) {
      return { valid: false, error: "Invalid OTP" };
    }

    // Clear OTP after successful verification
    this.store.delete(phone);
    return { valid: true };
  }
}

// Singleton instance
export const otpStore = new OTPStore();
