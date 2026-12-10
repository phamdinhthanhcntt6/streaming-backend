import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors.js";

type BodyParserError = { type: string; status: number };

const isBodyParserError = (error: unknown): error is BodyParserError =>
  typeof error === "object" &&
  error !== null &&
  "type" in error &&
  "status" in error;

const toError = (value: unknown): Error =>
  value instanceof Error ? value : new Error(String(value));

export const errorHandler = (
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (error instanceof AppError) {
    if (error.cause) res.err = toError(error.cause);
    return res.status(error.statusCode).json({ message: error.message });
  }

  if (isBodyParserError(error)) {
    const message =
      error.type === "entity.parse.failed"
        ? "Invalid JSON body"
        : "Invalid request body";
    return res.status(error.status).json({ message });
  }

  res.err = toError(error);
  return res
    .status(500)
    .json({ message: "Internal server error", requestId: req.id });
};
