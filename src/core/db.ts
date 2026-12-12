import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "./env.js";
import { logger } from "./logger.js";

const SLOW_QUERY_MS = 200;

export const pool = new Pool({ connectionString: env.DATABASE_URL });

export const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
  log: [{ emit: "event", level: "query" }],
});

prisma.$on("query", (event) => {
  if (event.duration < SLOW_QUERY_MS) return;

  logger.warn(
    {
      event: "slow_query",
      sql: event.query,
      durationMs: Math.round(event.duration),
    },
    "Slow database query",
  );
});
