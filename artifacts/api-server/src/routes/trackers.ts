import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  trackersTable,
  priceHistoryTable,
  notificationsTable,
} from "@workspace/db";
import { and, asc, desc, eq } from "drizzle-orm";
import {
  CreateTrackerBody,
  UpdateTrackerBody,
} from "@workspace/api-zod";
import { requireAuth, asAuthed, getUserContact } from "../lib/auth";
import { scrapeProduct, ScraperError, type Store } from "../lib/scraper";
import { checkSingleTracker } from "../lib/checkPrices";
import { sendPriceDropEmail } from "../lib/email";
import { serializeTracker } from "../lib/serializers";

const router: IRouter = Router();

router.use("/trackers", requireAuth);

router.get("/trackers", async (req, res) => {
  const userId = asAuthed(req).userId;
  const rows = await db
    .select()
    .from(trackersTable)
    .where(eq(trackersTable.userId, userId))
    .orderBy(desc(trackersTable.createdAt));
  res.json(rows.map(serializeTracker));
});

router.post("/trackers", async (req, res) => {
  const userId = asAuthed(req).userId;
  const parsed = CreateTrackerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "URL and target price are required" });
    return;
  }
  const { url, targetPrice, nickname } = parsed.data;
  if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
    res.status(400).json({ error: "Target price must be greater than 0" });
    return;
  }

  try {
    const product = await scrapeProduct(url);

    const existing = await db
      .select({ id: trackersTable.id })
      .from(trackersTable)
      .where(
        and(
          eq(trackersTable.userId, userId),
          eq(trackersTable.productKey, product.productKey),
        ),
      )
      .limit(1);
    if (existing.length > 0) {
      res
        .status(409)
        .json({ error: "You are already tracking this product" });
      return;
    }

    const triggeredImmediately = product.currentPrice <= targetPrice;
    const now = new Date();

    const [created] = await db
      .insert(trackersTable)
      .values({
        userId,
        store: product.store,
        title: product.title,
        nickname: nickname ?? null,
        imageUrl: product.imageUrl,
        productUrl: product.productUrl,
        productKey: product.productKey,
        currency: product.currency,
        originalPrice: String(product.currentPrice),
        currentPrice: String(product.currentPrice),
        targetPrice: String(targetPrice),
        status: triggeredImmediately ? "triggered" : "active",
        lastCheckedAt: now,
        triggeredAt: triggeredImmediately ? now : null,
      })
      .returning();

    if (!created) {
      res.status(500).json({ error: "Failed to create tracker" });
      return;
    }

    await db.insert(priceHistoryTable).values({
      trackerId: created.id,
      price: String(product.currentPrice),
    });

    if (triggeredImmediately) {
      try {
        const savings = Math.max(0, product.currentPrice - product.currentPrice);
        const contact = await getUserContact(userId);
        const emailResult = await sendPriceDropEmail({
          to: contact.email || "",
          userName: contact.firstName,
          productTitle: product.title,
          store: product.store as Store,
          imageUrl: product.imageUrl,
          productUrl: product.productUrl,
          currency: product.currency,
          currentPrice: product.currentPrice,
          targetPrice,
          originalPrice: product.currentPrice,
          savings,
        });
        await db.insert(notificationsTable).values({
          userId,
          trackerId: created.id,
          title: product.title,
          store: product.store,
          imageUrl: product.imageUrl,
          productUrl: product.productUrl,
          currency: product.currency,
          priceAtAlert: String(product.currentPrice),
          targetPrice: String(targetPrice),
          originalPrice: String(product.currentPrice),
          savings: String(savings),
          emailSent: emailResult.ok,
        });
        req.log.info(
          { trackerId: created.id, emailSent: emailResult.ok },
          "Tracker created at-or-below target — alert sent",
        );
      } catch (e) {
        req.log.warn({ err: e, trackerId: created.id }, "Immediate alert failed");
      }
    }

    res.status(201).json(serializeTracker(created));
  } catch (err) {
    if (err instanceof ScraperError) {
      const status = err.code === "UNSUPPORTED_STORE" ? 400 : 502;
      res.status(status).json({ error: err.message, code: err.code });
      return;
    }
    req.log.error({ err }, "Create tracker failed");
    res.status(500).json({ error: "Failed to create tracker" });
  }
});

router.get("/trackers/:id", async (req, res) => {
  const userId = asAuthed(req).userId;
  const id = req.params["id"];
  if (!id) {
    res.status(400).json({ error: "Missing id" });
    return;
  }
  const rows = await db
    .select()
    .from(trackersTable)
    .where(and(eq(trackersTable.id, id), eq(trackersTable.userId, userId)))
    .limit(1);
  const tracker = rows[0];
  if (!tracker) {
    res.status(404).json({ error: "Tracker not found" });
    return;
  }
  const history = await db
    .select({
      price: priceHistoryTable.price,
      checkedAt: priceHistoryTable.checkedAt,
    })
    .from(priceHistoryTable)
    .where(eq(priceHistoryTable.trackerId, id))
    .orderBy(asc(priceHistoryTable.checkedAt))
    .limit(500);

  res.json({
    ...serializeTracker(tracker),
    history: history.map((h) => ({
      price: Number(h.price),
      checkedAt: h.checkedAt.toISOString(),
    })),
  });
});

router.patch("/trackers/:id", async (req, res) => {
  const userId = asAuthed(req).userId;
  const id = req.params["id"];
  if (!id) {
    res.status(400).json({ error: "Missing id" });
    return;
  }
  const parsed = UpdateTrackerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid update body" });
    return;
  }
  const updates: Record<string, unknown> = {};
  if (parsed.data.targetPrice !== undefined) {
    if (
      !Number.isFinite(parsed.data.targetPrice) ||
      parsed.data.targetPrice <= 0
    ) {
      res.status(400).json({ error: "Target price must be greater than 0" });
      return;
    }
    updates["targetPrice"] = String(parsed.data.targetPrice);
  }
  if (parsed.data.nickname !== undefined) updates["nickname"] = parsed.data.nickname;
  if (parsed.data.status !== undefined) updates["status"] = parsed.data.status;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "Nothing to update" });
    return;
  }

  const [updated] = await db
    .update(trackersTable)
    .set(updates)
    .where(and(eq(trackersTable.id, id), eq(trackersTable.userId, userId)))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Tracker not found" });
    return;
  }
  res.json(serializeTracker(updated));
});

router.delete("/trackers/:id", async (req, res) => {
  const userId = asAuthed(req).userId;
  const id = req.params["id"];
  if (!id) {
    res.status(400).json({ error: "Missing id" });
    return;
  }
  const owned = await db
    .select({ id: trackersTable.id })
    .from(trackersTable)
    .where(and(eq(trackersTable.id, id), eq(trackersTable.userId, userId)))
    .limit(1);
  if (owned.length === 0) {
    res.status(404).json({ error: "Tracker not found" });
    return;
  }
  await db.delete(priceHistoryTable).where(eq(priceHistoryTable.trackerId, id));
  await db
    .delete(notificationsTable)
    .where(eq(notificationsTable.trackerId, id));
  await db.delete(trackersTable).where(eq(trackersTable.id, id));
  res.status(204).end();
});

router.post("/trackers/:id/check", async (req, res) => {
  const userId = asAuthed(req).userId;
  const id = req.params["id"];
  if (!id) {
    res.status(400).json({ error: "Missing id" });
    return;
  }
  const owned = await db
    .select({ id: trackersTable.id })
    .from(trackersTable)
    .where(and(eq(trackersTable.id, id), eq(trackersTable.userId, userId)))
    .limit(1);
  if (owned.length === 0) {
    res.status(404).json({ error: "Tracker not found" });
    return;
  }
  await checkSingleTracker(id);
  const refreshed = await db
    .select()
    .from(trackersTable)
    .where(eq(trackersTable.id, id))
    .limit(1);
  if (!refreshed[0]) {
    res.status(404).json({ error: "Tracker not found" });
    return;
  }
  res.json(serializeTracker(refreshed[0]));
});

export default router;
