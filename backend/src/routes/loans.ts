import { Prisma } from "@prisma/client";
import { Router, Request, Response } from "express";
import { z } from "zod";
import prisma from "../lib/prisma.js";
import { sendApiError, sendValidationError } from "../lib/http.js";

const router = Router();
export const idSchema = z.string().uuid();
const dateTimeSchema = z.string().datetime({ offset: true }).transform((value) => new Date(value));

export const createLoanSchema = z.object({
  direction: z.enum(["LENT", "BORROWED"]),
  gameId: idSchema.optional(),
  title: z.string().trim().min(1).max(120).optional(),
  counterparty: z.string().trim().min(1).max(100),
  dueAt: dateTimeSchema.nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
}).superRefine((loan, context) => {
  if (loan.direction === "LENT" && !loan.gameId) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["gameId"], message: "Choose a game from your collection" });
  }
  if (loan.direction === "BORROWED" && !loan.title) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["title"], message: "Enter the borrowed game title" });
  }
  if (loan.direction === "BORROWED" && loan.gameId) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["gameId"], message: "Borrowed games are not part of your collection" });
  }
  if (loan.direction === "LENT" && loan.title) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["title"], message: "The title comes from the selected collection game" });
  }
});

export const updateLoanSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  counterparty: z.string().trim().min(1).max(100).optional(),
  dueAt: dateTimeSchema.nullable().optional(),
  returnedAt: dateTimeSchema.nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
}).refine((loan) => Object.keys(loan).length > 0, "Provide at least one field");

export const listLoanQuerySchema = z.object({
  direction: z.enum(["LENT", "BORROWED"]).optional(),
  status: z.enum(["ACTIVE", "RETURNED", "ALL"]).default("ACTIVE"),
  q: z.string().trim().max(120).optional(),
  gameId: idSchema.optional(),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

const loanInclude = { game: { select: { id: true, name: true, maker: true } } } satisfies Prisma.LoanInclude;
type LoanRecord = Prisma.LoanGetPayload<{ include: typeof loanInclude }>;

function presentLoan(loan: LoanRecord) {
  return { ...loan, title: loan.game?.name ?? loan.title };
}

function sendLoanValidationError(res: Response, error: z.ZodError) {
  sendValidationError(res, error, "Invalid loan request");
}

router.get("/", async (req: Request, res: Response) => {
  const parsed = listLoanQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    sendLoanValidationError(res, parsed.error);
    return;
  }
  const { direction, status, q, gameId, page, pageSize } = parsed.data;
  const where: Prisma.LoanWhereInput = {
    ...(direction ? { direction } : {}),
    ...(gameId ? { gameId } : {}),
    ...(status === "ACTIVE" ? { returnedAt: null } : status === "RETURNED" ? { returnedAt: { not: null } } : {}),
    ...(q ? {
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { counterparty: { contains: q, mode: "insensitive" } },
        { game: { is: { name: { contains: q, mode: "insensitive" } } } },
      ],
    } : {}),
  };
  const [loans, total] = await Promise.all([
    prisma.loan.findMany({
      where,
      orderBy: [{ returnedAt: "asc" }, { dueAt: "asc" }, { loanedAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: loanInclude,
    }),
    prisma.loan.count({ where }),
  ]);
  res.json({
    data: loans.map(presentLoan),
    pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  });
});

router.post("/", async (req: Request, res: Response) => {
  const parsed = createLoanSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    sendLoanValidationError(res, parsed.error);
    return;
  }
  const input = parsed.data;
  if (input.dueAt && input.dueAt < new Date()) {
    sendApiError(res, 422, "The expected return date must be in the future");
    return;
  }
  let title = input.title ?? "";
  if (input.direction === "LENT") {
    const game = await prisma.game.findFirst({
      where: { id: input.gameId, deletedGame: { is: null } },
      select: { id: true, name: true },
    });
    if (!game) {
      sendApiError(res, 404, "Collection game not found");
      return;
    }
    title = game.name;
  }

  try {
    const loan = await prisma.loan.create({
      data: {
        direction: input.direction,
        gameId: input.direction === "LENT" ? input.gameId : null,
        title,
        counterparty: input.counterparty,
        dueAt: input.dueAt ?? null,
        notes: input.notes?.trim() || null,
      },
      include: loanInclude,
    });
    res.status(201).json({ data: presentLoan(loan) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      sendApiError(res, 409, "This collection game is already lent out");
      return;
    }
    throw error;
  }
});

router.patch("/:id", async (req: Request, res: Response) => {
  const id = idSchema.safeParse(req.params.id);
  const parsed = updateLoanSchema.safeParse(req.body ?? {});
  if (!id.success || !parsed.success) {
    if (!id.success) sendLoanValidationError(res, id.error);
    else if (!parsed.success) sendLoanValidationError(res, parsed.error);
    return;
  }
  const existing = await prisma.loan.findUnique({
    where: { id: id.data },
    select: { id: true, direction: true, loanedAt: true },
  });
  if (!existing) {
    sendApiError(res, 404, "Loan not found");
    return;
  }
  if (existing.direction === "LENT" && parsed.data.title !== undefined) {
    sendApiError(res, 422, "A lent game title is managed by its collection record");
    return;
  }
  if (parsed.data.dueAt && parsed.data.dueAt < existing.loanedAt) {
    sendApiError(res, 422, "The expected return date cannot be before the loan date");
    return;
  }
  if (parsed.data.returnedAt && parsed.data.returnedAt < existing.loanedAt) {
    sendApiError(res, 422, "The return date cannot be before the loan date");
    return;
  }
  const loan = await prisma.loan.update({
    where: { id: id.data },
    data: parsed.data,
    include: loanInclude,
  });
  res.json({ data: presentLoan(loan) });
});

router.delete("/:id", async (req: Request, res: Response) => {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) {
    sendLoanValidationError(res, id.error);
    return;
  }
  const deleted = await prisma.loan.deleteMany({ where: { id: id.data } });
  if (deleted.count === 0) {
    sendApiError(res, 404, "Loan not found");
    return;
  }
  res.status(204).end();
});

export default router;
