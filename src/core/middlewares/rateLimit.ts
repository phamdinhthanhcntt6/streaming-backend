import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import type { Request, Response } from "express";

const FIFTEEN_MINS = 15 * 60 * 1000;

const userOrIpKey = (req: Request, res: Response) => {
  const userId = res.locals.userId as string | undefined;
  if (!userId) return `ip:${ipKeyGenerator(req.ip ?? "")}`;
  return `user:${userId}`;
};

export const recordPlayLimiter = rateLimit({
  windowMs: FIFTEEN_MINS,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: userOrIpKey,
  message: { message: "Too many play events. Please try again later." },
  handler: (req, res, _next, options) => {
    req.log.warn(
      {
        event: "rate_limited",
        limiter: "record_play",
        key: userOrIpKey(req, res),
      },
      "Rate limit exceeded",
    );
    res.status(options.statusCode).json(options.message);
  },
});
