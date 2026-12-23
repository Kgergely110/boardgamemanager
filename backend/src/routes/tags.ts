import { Router, Request, Response } from "express";
import { z } from "zod";
import prisma from "../lib/prisma.js";
import { sendApiError, sendValidationError } from "../lib/http.js";

const router = Router();
export const createTagSchema = z.object({
  name: z.string().trim().transform((name) => name.replace(/^#+\s*/, "").toLowerCase()).pipe(z.string().min(1).max(40)),
});
export const updateTagSchema = createTagSchema;
export const tagIdSchema = z.string().uuid();

router.get("/", async (_req: Request, res: Response) => {
  const tags = await prisma.tag.findMany({
    where: { games: { some: { deletedGame: { is: null } } } },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      color: true,
      _count: { select: { games: { where: { deletedGame: { is: null } } } } },
    },
  });
  res.json({ data: tags.map(({ _count, ...tag }) => ({ ...tag, gameCount: _count.games })) });
});

router.get("/unused", async (_req: Request, res: Response) => {
  const tags = await prisma.tag.findMany({
    where: { games: { none: {} } },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  res.json({ data: { count: tags.length, tags } });
});

router.post("/", async (req: Request, res: Response) => {
  const result = createTagSchema.safeParse(req.body);
  if (!result.success) {
    sendValidationError(res, result.error, "Invalid tag");
    return;
  }

  const existing = await prisma.tag.findUnique({
    where: { name: result.data.name },
    select: { id: true, name: true, color: true },
  });
  if (existing) {
    res.json({ data: existing });
    return;
  }

  const tag = await prisma.tag.upsert({
    where: { name: result.data.name },
    create: { name: result.data.name },
    update: {},
    select: { id: true, name: true, color: true },
  });
  res.status(201).json({ data: tag });
});

router.patch("/:id", async (req: Request, res: Response) => {
  const id = tagIdSchema.safeParse(req.params.id);
  const result = updateTagSchema.safeParse(req.body);
  if (!id.success) {
    sendValidationError(res, id.error, "Invalid tag id");
    return;
  }
  if (!result.success) {
    sendValidationError(res, result.error, "Invalid tag");
    return;
  }

  const tag = await prisma.tag.findUnique({
    where: { id: id.data },
    select: { id: true },
  });
  if (!tag) {
    sendApiError(res, 404, "Tag not found");
    return;
  }

  const existing = await prisma.tag.findUnique({
    where: { name: result.data.name },
    select: { id: true },
  });
  if (existing && existing.id !== tag.id) {
    sendApiError(res, 409, "A tag with this exact name already exists");
    return;
  }

  const updated = await prisma.tag.update({
    where: { id: tag.id },
    data: { name: result.data.name },
    select: { id: true, name: true, color: true },
  });
  res.json({ data: updated });
});

router.delete("/unused", async (_req: Request, res: Response) => {
  const deleted = await prisma.tag.deleteMany({
    where: { games: { none: {} } },
  });
  res.json({ data: { deletedCount: deleted.count } });
});

router.delete("/:id", async (req: Request, res: Response) => {
  const id = tagIdSchema.safeParse(req.params.id);
  if (!id.success) {
    sendValidationError(res, id.error, "Invalid tag id");
    return;
  }

  const deleted = await prisma.tag.deleteMany({ where: { id: id.data } });
  if (deleted.count === 0) {
    sendApiError(res, 404, "Tag not found");
    return;
  }
  res.status(204).end();
});

export default router;
