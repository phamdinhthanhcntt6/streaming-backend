import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./core/env.js";
import { logger } from "./core/logger.js";
import { errorHandler } from "./core/middlewares/errorHandler.js";
import { apiLimiter } from "./core/middlewares/rateLimit.js";
import { requestLogger } from "./core/middlewares/requestLogger.js";
import { passport } from "./core/passport.js";
import { registerProcessErrorHandlers } from "./core/processErrors.js";
import authRoutes from "./modules/auth/auth.routes.js";
import imageRoutes from "./modules/image/image.routes.js";
import musicRoutes from "./modules/music/music.routes.js";
import verificationRoutes from "./modules/verification/verification.routes.js";
import { verifyOrigin } from "./core/middlewares/verifyOrigin.js";

const app = express();

app.disable("x-powered-by");
if (env.TRUST_PROXY > 0) app.set("trust proxy", env.TRUST_PROXY);

app.use(requestLogger);
app.use(helmet());

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    exposedHeaders: ["X-Request-Id", "Retry-After"],
  }),
);

app.use("/api", apiLimiter);
app.use("/api", verifyOrigin);

app.use(express.json({ limit: "100kb" }));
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
