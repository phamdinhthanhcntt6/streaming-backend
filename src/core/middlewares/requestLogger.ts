import { randomUUID } from "node:crypto";
import type { Response } from "express";
import type { SerializedRequest, SerializedResponse } from "pino";
import { pinoHttp } from "pino-http";
import { logger } from "../logger.js";

const REQUEST_ID_PATTERN = /^[\w-]{1,64}$/;

export const requestLogger = pinoHttp({
  logger,
  genReqId: (req, res) => {
    const incoming = req.headers["x-request-id"];
    const id =
      typeof incoming === "string" && REQUEST_ID_PATTERN.test(incoming)
        ? incoming
        : randomUUID();
    res.setHeader("X-Request-Id", id);
    return id;
  },

  serializers: {
    req: (req: SerializedRequest) => ({
      id: req.id,
      method: req.method,
      url: req.url,
    }),
    res: (res: SerializedResponse) => ({ statusCode: res.statusCode }),
  },

  customSuccessMessage: (req, res, responseTime) =>
    `${req.method} ${req.url} ${res.statusCode} ${responseTime}ms`,

  customLogLevel: (_req, res, err) => {
    if (err || res.statusCode >= 500) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },

  customProps: (_req, res) => ({
    userId: (res as Response).locals.userId,
  }),
});
