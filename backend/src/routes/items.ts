import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, HttpError } from "../lib/http";
import { requireAuth } from "../middleware/auth";

const router = Router();

const text = z.string().trim().min(1, "Item text is required").max(500, "Item text is too long");
const dueDate = z.string().datetime().nullable().optional();

const createSchema = z.object({ text, dueDate });
const updateSchema = z.object({
  text: text.optional(),
  done: z.boolean().optional(),
  dueDate,
});

const toDate = (v: string | null | undefined) => (v === undefined ? undefined : v === null ? null : new Date(v));

// Add an item to one of the user's lists
router.post(
  "/lists/:listId/items",
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = createSchema.parse(req.body);

    const list = await prisma.list.findFirst({
      where: { id: String(req.params.listId), userId: req.userId },
      select: { id: true },
    });
    if (!list) throw new HttpError(404, "List not found");

    const item = await prisma.item.create({
      data: { text: data.text, dueDate: toDate(data.dueDate), listId: list.id },
    });
    res.status(201).json(item);
  })
);

// Edit text, toggle done, or change due date. Ownership is checked through the parent list.
router.patch(
  "/items/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const data = updateSchema.parse(req.body);

    const result = await prisma.item.updateMany({
      where: { id: String(req.params.id), list: { userId: req.userId } },
      data: { text: data.text, done: data.done, dueDate: toDate(data.dueDate) },
    });
    if (result.count === 0) throw new HttpError(404, "Item not found");

    const item = await prisma.item.findUnique({ where: { id: String(req.params.id) } });
    res.json(item);
  })
);

router.delete(
  "/items/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const result = await prisma.item.deleteMany({
      where: { id: String(req.params.id), list: { userId: req.userId } },
    });
    if (result.count === 0) throw new HttpError(404, "Item not found");
    res.status(204).end();
  })
);

export default router;