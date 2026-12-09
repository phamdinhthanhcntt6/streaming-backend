import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const FIFTEEN_MINS = 15 * 60 * 1000;

export const recordPlayLimiter = rateLimit({
  windowMs: FIFTEEN_MINS,
  limit: 60,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req, res) => {
    const userId = res.locals.userId as string | undefined;
    if (!userId) return `ip:${ipKeyGenerator(req.ip ?? "")}`;
    return `user:${userId}`;
  },
  message: { message: "Too many play events. Please try again later." },
});
