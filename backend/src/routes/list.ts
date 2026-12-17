
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, HttpError } from "../lib/http";
import { requireAuth } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

const nameSchema = z.object({
  name: z.string().trim().min(1, "List name is required").max(100, "List name is too long"),
});

// Get all lists belonging to the logged-in user
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const lists = await prisma.list.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: "desc" },
      include: { items: { select: { done: true } } },
    });

    res.json(
      lists.map((l) => ({
        id: l.id,
        name: l.name,
        createdAt: l.createdAt,
        openCount: l.items.filter((i) => !i.done).length,
        totalCount: l.items.length,
      }))
    );
  })
);

// Create a list
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { name } = nameSchema.parse(req.body);
    const list = await prisma.list.create({
      data: { name, userId: req.userId! },
    });

    res.status(201).json({
      id: list.id,
      name: list.name,
      createdAt: list.createdAt,
      openCount: 0,
      totalCount: 0,
    });
  })
);

// Get one list and its items
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const list = await prisma.list.findFirst({
      where: { id: String(req.params.id), userId: req.userId },
      include: {
        items: { orderBy: [{ done: "asc" }, { createdAt: "asc" }] },
      },
    });

    if (!list) throw new HttpError(404, "List not found");

    res.json({
      id: list.id,
      name: list.name,
      openCount: list.items.filter((i) => !i.done).length,
      totalCount: list.items.length,
      items: list.items,
    });
  })
);

// Rename a list
router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const { name } = nameSchema.parse(req.body);

    const result = await prisma.list.updateMany({
      where: { id: String(req.params.id), userId: req.userId },
      data: { name },
    });

    if (result.count === 0) throw new HttpError(404, "List not found");

    res.json({ id: String(req.params.id), name });
  })
);

// Delete a list
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const result = await prisma.list.deleteMany({
      where: { id: String(req.params.id), userId: req.userId },
    });

    if (result.count === 0) throw new HttpError(404, "List not found");

    res.status(204).end();
  })
);

export default router;
