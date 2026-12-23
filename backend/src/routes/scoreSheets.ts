import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { Request, Response, Router } from "express";
import { z } from "zod";
import prisma from "../lib/prisma.js";
import { sendApiError, sendValidationError } from "../lib/http.js";
import { scoreSheetInputSchema, scoreSheetSnapshotSchema } from "../lib/scoreSheet.js";

const router = Router();
const gameIdSchema = z.string().uuid();

router.get("/:gameId/score-sheet", async (req: Request, res: Response) => {
  const parsedId = gameIdSchema.safeParse(req.params.gameId);
  if (!parsedId.success) {
    sendValidationError(res, parsedId.error, "Invalid game id");
    return;
  }

  const game = await prisma.game.findFirst({
    where: { id: parsedId.data, deletedGame: { is: null } },
    select: { scoreSheet: true },
  });
  if (!game) {
    sendApiError(res, 404, "Game not found");
    return;
  }

  const parsedSheet = scoreSheetSnapshotSchema.nullable().safeParse(game.scoreSheet);
  if (!parsedSheet.success) {
    sendApiError(res, 500, "The saved score sheet is invalid");
    return;
  }
  res.json({ data: parsedSheet.data });
});

router.put("/:gameId/score-sheet", async (req: Request, res: Response) => {
  const parsedId = gameIdSchema.safeParse(req.params.gameId);
  const parsedSheet = scoreSheetInputSchema.safeParse(req.body);
  if (!parsedId.success) {
    sendValidationError(res, parsedId.error, "Invalid game id");
    return;
  }
  if (!parsedSheet.success) {
    sendValidationError(res, parsedSheet.error, "Invalid game score sheet");
    return;
  }

  const exists = await prisma.game.findFirst({
    where: { id: parsedId.data, deletedGame: { is: null } },
    select: { id: true },
  });
  if (!exists) {
    sendApiError(res, 404, "Game not found");
    return;
  }

  const scoreSheet = {
    calculationVersion: 1 as const,
    columns: parsedSheet.data.columns.map((column) => ({ id: randomUUID(), ...column })),
    bonusLabel: parsedSheet.data.bonusLabel,
  };
  await prisma.game.update({
    where: { id: exists.id },
    data: { scoreSheet: scoreSheet as Prisma.InputJsonValue },
  });
  res.json({ data: scoreSheet });
});

router.delete("/:gameId/score-sheet", async (req: Request, res: Response) => {
  const parsedId = gameIdSchema.safeParse(req.params.gameId);
  if (!parsedId.success) {
    sendValidationError(res, parsedId.error, "Invalid game id");
    return;
  }
  const updated = await prisma.game.updateMany({
    where: { id: parsedId.data, deletedGame: { is: null } },
    data: { scoreSheet: Prisma.DbNull },
  });
  if (updated.count === 0) {
    sendApiError(res, 404, "Game not found");
    return;
  }
  res.status(204).end();
});

export default router;
