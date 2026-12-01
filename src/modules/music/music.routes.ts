import { Router } from "express";
import {
  validateBody,
  validateQuery,
} from "../../core/middlewares/validate.js";
import { optionalAuth, requireAuth } from "../auth/auth.middleware.js";
import {
  addFavoriteTrack,
  clearMyPlayHistory,
  getMusicDashboard,
  getMyPlayHistory,
  recordTrackPlay,
  removeFavoriteTrack,
} from "./music.controller.js";
import { playHistoryQuerySchema, recordPlaySchema } from "./music.schema.js";

const router = Router();

router.get("/dashboard", optionalAuth, getMusicDashboard);
router.post("/tracks/:trackId/favorite", requireAuth, addFavoriteTrack);
router.delete("/tracks/:trackId/favorite", requireAuth, removeFavoriteTrack);
router.post(
  "/tracks/:trackId/plays",
  optionalAuth,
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

export default router;
