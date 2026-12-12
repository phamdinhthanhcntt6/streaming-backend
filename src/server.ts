import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { env } from "./core/env.js";
import { logger } from "./core/logger.js";
import { errorHandler } from "./core/middlewares/errorHandler.js";
import { requestLogger } from "./core/middlewares/requestLogger.js";
import { passport } from "./core/passport.js";

import authRoutes from "./modules/auth/auth.routes.js";
import imageRoutes from "./modules/image/image.routes.js";
import musicRoutes from "./modules/music/music.routes.js";
import verificationRoutes from "./modules/verification/verification.routes.js";
import { registerProcessErrorHandlers } from "./core/processErrors.js";

const app = express();

app.use(requestLogger);

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    exposedHeaders: ["X-Request-Id"],
  }),
);

app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());

app.use("/api/auth", authRoutes);
app.use("/api/music", musicRoutes);
app.use("/api/images", imageRoutes);
app.use("/api/verification", verificationRoutes);

app.use(errorHandler);

const server = app.listen(env.PORT, (error) => {
  if (error) throw error;
  logger.info(`Server is running on port ${env.PORT}`);
});

registerProcessErrorHandlers(server);
