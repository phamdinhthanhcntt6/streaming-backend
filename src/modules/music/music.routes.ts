import { Router } from "express";
import { recordPlayLimiter } from "../../core/middlewares/rateLimit.js";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../../core/middlewares/validate.js";
import { optionalAuth, requireAuth } from "../auth/auth.middleware.js";
import {
  addFavoriteTrack,
  clearMyPlayHistory,
  getMusicDashboard,
  getMyPlayHistory,
  getTrackDetail,
  recordTrackPlay,
  removeFavoriteTrack,
} from "./music.controller.js";
import {
  playHistoryQuerySchema,
  recordPlaySchema,
  trackSlugParamsSchema,
} from "./music.schema.js";

const router = Router();

router.get("/dashboard", optionalAuth, getMusicDashboard);
router.post("/tracks/:trackId/favorite", requireAuth, addFavoriteTrack);
router.delete("/tracks/:trackId/favorite", requireAuth, removeFavoriteTrack);
router.post(
  "/tracks/:trackId/plays",
  optionalAuth,
  recordPlayLimiter,
  validateBody(recordPlaySchema),
  recordTrackPlay,
);
router.get(
  "/me/history",
  requireAuth,
  validateQuery(playHistoryQuerySchema),
  getMyPlayHistory,
);
router.delete("/me/history", requireAuth, clearMyPlayHistory);
router.get(
  "/tracks/:slug",
  optionalAuth,
  validateParams(trackSlugParamsSchema),
  getTrackDetail,
);

export default router;
