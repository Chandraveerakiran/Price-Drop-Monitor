import { Router, type IRouter } from "express";
import { db, trackersTable, notificationsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth, asAuthed } from "../lib/auth";

const router: IRouter = Router();

router.get("/stats/dashboard", requireAuth, async (req, res) => {
  const userId = asAuthed(req).userId;

  const trackers = await db
    .select({
      status: trackersTable.status,
      currentPrice: trackersTable.currentPrice,
      targetPrice: trackersTable.targetPrice,
      originalPrice: trackersTable.originalPrice,
    })
    .from(trackersTable)
    .where(eq(trackersTable.userId, userId));

  const totalActive = trackers.filter((t) => t.status === "active").length;
  const totalTriggered = trackers.filter((t) => t.status === "triggered").length;

  const alerts = await db
    .select({
      savings: notificationsTable.savings,
    })
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, userId));

  const totalAlertsSent = alerts.length;
  const realizedSavings = alerts.reduce(
    (acc, n) => acc + Number(n.savings),
    0,
  );
  const potentialFromActive = trackers.reduce((acc, t) => {
    const orig = Number(t.originalPrice);
    const curr = Number(t.currentPrice);
    return acc + Math.max(0, orig - curr);
  }, 0);

  res.json({
    totalActive,
    totalTriggered,
    totalAlertsSent,
    totalPotentialSavings: Math.max(realizedSavings, potentialFromActive),
    currency: "INR",
  });
});

router.get("/stats/store-breakdown", requireAuth, async (req, res) => {
  const userId = asAuthed(req).userId;

  const rows = await db
    .select({
      store: trackersTable.store,
      trackerCount: sql<number>`count(*)::int`.as("tracker_count"),
      triggeredCount:
        sql<number>`sum(case when ${trackersTable.status} = 'triggered' then 1 else 0 end)::int`.as(
          "triggered_count",
        ),
      totalSavings: sql<string>`coalesce(sum(greatest(${trackersTable.originalPrice} - ${trackersTable.currentPrice}, 0)), 0)`.as(
        "total_savings",
      ),
    })
    .from(trackersTable)
    .where(eq(trackersTable.userId, userId))
    .groupBy(trackersTable.store);

  const notifAgg = await db
    .select({
      store: notificationsTable.store,
      total: sql<string>`coalesce(sum(${notificationsTable.savings}), 0)`.as(
        "total",
      ),
    })
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, userId))
    .groupBy(notificationsTable.store);

  const notifMap = new Map(
    notifAgg.map((n) => [n.store, Number(n.total)]),
  );

  const stores: Array<"amazon" | "flipkart"> = ["amazon", "flipkart"];
  const out = stores.map((s) => {
    const r = rows.find((x) => x.store === s);
    const fromActive = r ? Number(r.totalSavings) : 0;
    const fromAlerts = notifMap.get(s) ?? 0;
    return {
      store: s,
      trackerCount: r ? r.trackerCount : 0,
      triggeredCount: r ? r.triggeredCount : 0,
      totalSavings: Math.max(fromActive, fromAlerts),
    };
  });

  res.json(out);
});

export default router;
