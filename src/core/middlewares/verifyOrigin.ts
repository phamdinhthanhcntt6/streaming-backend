import type { NextFunction, Request, Response } from "express";
import { env } from "../env.js";
import { AppError } from "../errors.js";

const SAFE_MEDTHODS = ["GET", "HEAD", "OPTIONS"];
const ALLOW_ORIGINS = new URL(env.CLIENT_URL).origin;

export const verifyOrigin = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  if (SAFE_MEDTHODS.includes(req.method)) return next();

  const { origin } = req.headers;

  if (origin === ALLOW_ORIGINS) return next();

  req.log.warn(
    { event: "origin_rejected", origin, ip: req.ip },
    "Request origin rejected",
  );

  throw new AppError(403, "Invalid request origin");
};
