/**
 * In-memory Rate Limiter for API endpoints
 * Protects against brute force and abuse
 */

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

// In-memory store for rate limiting
// Key format: "type:identifier" (e.g., "login:94771234567")
const rateLimitStore = new Map<string, RateLimitRecord>();

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitStore.entries()) {
    if (now > record.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

export interface RateLimitConfig {
  /** Maximum number of requests allowed */
  maxRequests: number;
  /** Time window in seconds */
  windowSeconds: number;
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetIn: number; // seconds until reset
  message?: string;
}

/**
 * Check rate limit for an identifier
 */
export function checkRateLimit(
  type: string,
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  const key = `${type}:${identifier}`;
  const now = Date.now();
  const windowMs = config.windowSeconds * 1000;

  let record = rateLimitStore.get(key);

  // If no record or expired, create new one
  if (!record || now > record.resetTime) {
    record = {
      count: 1,
      resetTime: now + windowMs,
    };
    rateLimitStore.set(key, record);
    return {
      success: true,
      remaining: config.maxRequests - 1,
      resetIn: config.windowSeconds,
    };
  }

  // Increment count
  record.count++;

  // Check if over limit
  if (record.count > config.maxRequests) {
    const resetIn = Math.ceil((record.resetTime - now) / 1000);
    return {
      success: false,
      remaining: 0,
      resetIn,
      message: `Too many requests. Please try again in ${resetIn} seconds.`,
    };
  }

  return {
    success: true,
    remaining: config.maxRequests - record.count,
    resetIn: Math.ceil((record.resetTime - now) / 1000),
  };
}

/**
 * Get client IP from request headers
 */
export function getClientIP(request: Request): string {
  // Check various headers for the real IP
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }

  const realIP = request.headers.get("x-real-ip");
  if (realIP) {
    return realIP;
  }

  // Fallback
  return "unknown";
}

// ============================================
// Pre-configured rate limit configs
// ============================================

/** Rate limit for OTP sending - 3 requests per 5 minutes per phone */
export const OTP_SEND_LIMIT: RateLimitConfig = {
  maxRequests: 3,
  windowSeconds: 5 * 60, // 5 minutes
};

/** Rate limit for OTP verification - 5 attempts per 5 minutes per phone */
export const OTP_VERIFY_LIMIT: RateLimitConfig = {
  maxRequests: 5,
  windowSeconds: 5 * 60, // 5 minutes
};

/** Rate limit for login attempts - 5 attempts per 15 minutes per phone */
export const LOGIN_LIMIT: RateLimitConfig = {
  maxRequests: 5,
  windowSeconds: 15 * 60, // 15 minutes
};

/** Rate limit for registration - 3 attempts per hour per IP */
export const REGISTER_LIMIT: RateLimitConfig = {
  maxRequests: 3,
  windowSeconds: 60 * 60, // 1 hour
};

/** Rate limit for password reset - 3 attempts per 30 minutes per phone */
export const PASSWORD_RESET_LIMIT: RateLimitConfig = {
  maxRequests: 3,
  windowSeconds: 30 * 60, // 30 minutes
};

/** Rate limit for checkout submissions - 10 per hour per user */
export const CHECKOUT_LIMIT: RateLimitConfig = {
  maxRequests: 10,
  windowSeconds: 60 * 60, // 1 hour
};

/** General API rate limit - 100 requests per minute per IP */
export const GENERAL_API_LIMIT: RateLimitConfig = {
  maxRequests: 100,
  windowSeconds: 60, // 1 minute
};
