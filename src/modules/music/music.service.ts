import { prisma } from "../../core/db.js";
import { AppError } from "../../core/errors.js";
import {
  CreditRole,
  Prisma,
  TrackStatus,
} from "../../generated/prisma/client.js";
import type { PlayHistoryQuery, RecordPlayInput } from "./music.schema.js";

const COMPLETED_RATIO = 0.9;

const incrementPlayCount = (trackId: string) => {
  return prisma.track.update({
    where: { id: trackId },
    data: { playCount: { increment: 1 } },
    select: { playCount: true },
  });
};

export const recordPlay = async (
  userId: string | null,
  trackId: string,
  { progressMs }: RecordPlayInput,
) => {
  const track = await prisma.track.findUnique({
    where: { id: trackId, status: TrackStatus.PUBLISHED },
    select: { durationMs: true },
  });

  if (!track) throw new AppError(404, "Track not found");

  if (!userId) {
    const { playCount } = await incrementPlayCount(trackId);
    return { id: null, playCount };
  }

  const playedMs = Math.min(progressMs, track.durationMs);
  const completed = playedMs >= track.durationMs * COMPLETED_RATIO;

  const [play, { playCount }] = await prisma.$transaction([
    prisma.playHistory.create({
      data: { userId, trackId, progressMs: playedMs, completed },
      select: { id: true },
    }),
    incrementPlayCount(trackId),
  ]);

  return { id: play.id, playCount };
};

interface HistoryRow {
  id: string;
  trackId: string;
  playedAt: Date;
  progressMs: number;
  completed: boolean;
}

export const getPlayHistory = async (
  userId: string,
  { cursor, limit }: PlayHistoryQuery,
) => {
  const afterCursor = cursor
    ? Prisma.sql`AND (h."playedAt",h.id) < (SELECT "playedAt", id FROM "PlayHistory" WHERE id = ${cursor} AND "userId" = ${userId})`
    : Prisma.empty;

  const rows = await prisma.$queryRaw<HistoryRow[]>`
    SELECT h.id, h."trackId", h."playedAt", h."progressMs", h.completed
    FROM (
      SELECT *,
        LAG("trackId") OVER (ORDER BY "playedAt" DESC, id DESC) AS "prevTrackId"
      FROM "PlayHistory"
      WHERE "userId" = ${userId}
    ) h
    WHERE h."prevTrackId" IS DISTINCT FROM h."trackId"
    ${afterCursor}
    ORDER BY h."playedAt" DESC, h.id DESC
    LIMIT ${limit + 1}
  `;

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  const tracks = await prisma.track.findMany({
    where: {
      id: { in: page.map((row) => row.trackId) },
      status: TrackStatus.PUBLISHED,
    },
    select: {
      id: true,
      title: true,
      slug: true,
      durationMs: true,
      coverUrl: true,
      audioUrl: true,
      credits: {
        where: {
          role: { in: [CreditRole.PRIMARY_ARTIST, CreditRole.FEATURED_ARTIST] },
        },
        orderBy: { position: "asc" },
        select: { artist: { select: { id: true, name: true } } },
      },
    },
  });

  const trackById = new Map(tracks.map((track) => [track.id, track]));

  const items = page.flatMap((row) => {
    const track = trackById.get(row.trackId);
    if (!track) return [];

    const { credits, ...trackInfo } = track;
    return [
      {
        id: row.id,
        playedAt: row.playedAt,
        progressMs: row.progressMs,
        completed: row.completed,
        track: {
          ...trackInfo,
          artists: credits.map((credit) => credit.artist),
        },
      },
    ];
  });

  return {
    items,
    nextCursor: hasMore ? page[page.length - 1]!.id : null,
  };
};

export const clearPlayHistory = async (userId: string) => {
  const { count } = await prisma.playHistory.deleteMany({
    where: { userId },
  });

  return { deletedCount: count };
};

const ARTIST_ROLES: CreditRole[] = [
  CreditRole.PRIMARY_ARTIST,
  CreditRole.FEATURED_ARTIST,
];

export const getTrackBySlug = async (slug: string, userId: string | null) => {
  const [track, favorite] = await Promise.all([
    prisma.track.findUnique({
      where: { slug, status: TrackStatus.PUBLISHED },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        durationMs: true,
        coverUrl: true,
        audioUrl: true,
        lyrics: true,
        releaseDate: true,
        playCount: true,
        album: {
          select: { id: true, title: true, slug: true, coverUrl: true },
        },
        credits: {
          orderBy: { position: "asc" },
          select: {
            role: true,
            artist: {
              select: {
                id: true,
                name: true,
                slug: true,
                avatarUrl: true,
                isVerified: true,
              },
            },
          },
        },
        genres: { select: { genre: { select: { name: true, slug: true } } } },
        _count: { select: { favorites: true } },
      },
    }),
    userId
      ? prisma.favoriteTrack.findFirst({
          where: { userId, track: { slug } },
          select: { trackId: true },
        })
      : null,
  ]);

  if (!track) throw new AppError(404, "Track not found");

  const { credits, genres, _count, ...rest } = track;

  return {
    ...rest,
    artists: credits
      .filter((c) => ARTIST_ROLES.includes(c.role))
      .map((c) => ({ ...c.artist, role: c.role })),
    composers: credits
      .filter((c) => c.role === CreditRole.COMPOSER)
      .map((c) => c.artist),
    genres: genres.map((g) => g.genre),
    favoriteCount: _count.favorites,
    isFavorite: favorite !== null,
  };
};
