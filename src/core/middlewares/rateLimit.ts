import type { Request, Response } from "express";
import rateLimit, { ipKeyGenerator, type Options } from "express-rate-limit";

const ONE_MINUTE = 60 * 1000;
const FIFTEEN_MINS = 15 * ONE_MINUTE;
const ONE_HOUR = 60 * ONE_MINUTE;

const userOrIpKey = (req: Request, res: Response) => {
  const userId = res.locals.userId as string | undefined;
  if (!userId) return `ip:${ipKeyGenerator(req.ip ?? "")}`;
  return `user:${userId}`;
};

type LimiterConfig = Pick<Options, "windowMs" | "limit"> &
  Partial<Pick<Options, "keyGenerator" | "skipSuccessfulRequests">> & {
    name: string;
    message: string;
  };

const createLimiter = ({ name, message, ...options }: LimiterConfig) =>
  rateLimit({
    ...options,
    identifier: name,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res, _next, { statusCode }) => {
      req.log.warn(
        {
          event: "rate_limited",
          limiter: name,
          ip: req.ip,
        },
        "Rate limit exeeded",
      );
      res.status(statusCode).json({ message });
    },
  });

export const recordPlayLimiter = createLimiter({
  name: "record_play",
  windowMs: FIFTEEN_MINS,
  limit: 60,
  keyGenerator: userOrIpKey,
  message: "Too many play events. Please try again later.",
});

export const loginIpLimiter = createLimiter({
  name: "login_ip",
  windowMs: FIFTEEN_MINS,
  limit: 10,
  skipSuccessfulRequests: true,
  message: "Too many login attempts. Please try again later.",
});

export const loginEmailLimiter = createLimiter({
  name: "login_email",
  windowMs: FIFTEEN_MINS,
  limit: 10,
  skipSuccessfulRequests: true,
  // A@x.com và a@x.com phải chung một bộ đếm
  keyGenerator: (req) => (req.body as { email: string }).email.toLowerCase(),
  message: "Too many login attempts. Please try again later.",
});

export const registerLimiter = createLimiter({
  name: "register",
  windowMs: ONE_HOUR,
  limit: 5,
  message: "Too many sign-up attempts. Please try again later.",
});

export const passwordCheckLimiter = createLimiter({
  name: "password_check",
  windowMs: FIFTEEN_MINS,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: userOrIpKey,
  message: "Too many attempts. Please try again later.",
});

export const apiLimiter = createLimiter({
  name: "api",
  windowMs: ONE_MINUTE,
  limit: 300,
  message: "Too many requests. Please slow down.",
});
