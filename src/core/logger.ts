import pino from "pino";
import { env } from "./env.js";

const isDev = env.NODE_ENV === "development";

const defaultLevel = {
  development: "debug",
  test: "silent",
  production: "info",
} as const;

export const logger = pino({
  level: env.LOG_LEVEL ?? defaultLevel[env.NODE_ENV],
  ...(isDev && {
    transport: {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:HH:MM:ss",
        ignore: "pid,hostname",
      },
    },
  }),
  redact: {
    paths: [
      "req.headers.cookie",
      "req.headers.authorization",
      'res.headers["set-cookie"]',
      "*.password",
      "*.currentPassword",
      "*.newPassword",
      "*.confirmPassword",
      "*.token",
    ],
    censor: "[REDACTED]",
  },
});
