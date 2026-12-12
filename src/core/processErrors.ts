import type { Server } from "node:http";
import { logger } from "./logger.js";

const FORCE_EXIT_MS = 10_000;

export const registerProcessErrorHandlers = (server: Server) => {
  let isShuttingDown = false;

  const shutdown = (err: unknown, event: string) => {
    logger.fatal({ err, event }, "Fatal process error, shutting down");

    if (isShuttingDown) return;
    isShuttingDown = true;

    server.close(() => process.exit(1));
    setTimeout(() => process.exit(1), FORCE_EXIT_MS).unref();
  };

  process.on("uncaughtException", (err) => shutdown(err, "uncaught_exception"));
  process.on("unhandledRejection", (reason) =>
    shutdown(reason, "unhandled_rejection"),
  );
};
