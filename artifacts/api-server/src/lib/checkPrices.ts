import { db } from "@workspace/db";
import {
  trackersTable,
  priceHistoryTable,
  notificationsTable,
  jobsLogTable,
} from "@workspace/db";
import { and, eq, lte, or, isNull } from "drizzle-orm";
import { fetchCurrentPrice, type Store } from "./scraper";
import { sendPriceDropEmail } from "./email";
import { getUserContact } from "./auth";
import { logger } from "./logger";

const CHECK_INTERVAL_MS = 2 * 60 * 60 * 1000; // 2 hours

export async function checkSingleTracker(trackerId: string): Promise<{
  triggered: boolean;
  failed: boolean;
  currentPrice: number | null;
  error?: string;
}> {
  const rows = await db
    .select()
    .from(trackersTable)
    .where(eq(trackersTable.id, trackerId))
    .limit(1);
  const tracker = rows[0];
  if (!tracker) return { triggered: false, failed: false, currentPrice: null };

  try {
    const price = await fetchCurrentPrice(
      tracker.productUrl,
      tracker.store as Store,
    );
    const target = Number(tracker.targetPrice);
    const original = Number(tracker.originalPrice);
    const now = new Date();

    await db.insert(priceHistoryTable).values({
      trackerId: tracker.id,
      price: String(price),
    });

    const shouldTrigger = price <= target && tracker.status === "active";
    const newStatus = shouldTrigger ? "triggered" : tracker.status;

    await db
      .update(trackersTable)
      .set({
        currentPrice: String(price),
        lastCheckedAt: now,
        lastError: null,
        status: newStatus,
        triggeredAt: shouldTrigger ? now : tracker.triggeredAt,
      })
      .where(eq(trackersTable.id, tracker.id));

    if (shouldTrigger) {
      const savings = Math.max(0, original - price);
      const contact = await getUserContact(tracker.userId);

      const emailResult = await sendPriceDropEmail({
        to: contact.email || "",
        userName: contact.firstName,
        productTitle: tracker.title,
        store: tracker.store as Store,
        imageUrl: tracker.imageUrl,
        productUrl: tracker.productUrl,
        currency: tracker.currency,
        currentPrice: price,
        targetPrice: target,
        originalPrice: original,
        savings,
      });

      await db.insert(notificationsTable).values({
        userId: tracker.userId,
        trackerId: tracker.id,
        title: tracker.title,
        store: tracker.store,
        imageUrl: tracker.imageUrl,
        productUrl: tracker.productUrl,
        currency: tracker.currency,
        priceAtAlert: String(price),
        targetPrice: String(target),
        originalPrice: String(original),
        savings: String(savings),
        emailSent: emailResult.ok,
      });

      logger.info(
        { trackerId: tracker.id, price, target, savings, emailSent: emailResult.ok },
        "Price drop triggered",
      );
    }

    return { triggered: shouldTrigger, failed: false, currentPrice: price };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    await db
      .update(trackersTable)
      .set({
        lastCheckedAt: new Date(),
        lastError: message.slice(0, 500),
      })
      .where(eq(trackersTable.id, tracker.id));
    logger.warn({ err, trackerId: tracker.id }, "Tracker check failed");
    return { triggered: false, failed: true, currentPrice: null, error: message };
  }
}

let isRunning = false;

export async function runScheduledCheck(jobName: string): Promise<{
  checked: number;
  triggered: number;
  failed: number;
}> {
  if (isRunning) {
    logger.warn("Scheduled check already running, skipping");
    return { checked: 0, triggered: 0, failed: 0 };
  }
  isRunning = true;
  const cutoff = new Date(Date.now() - CHECK_INTERVAL_MS + 60_000);
  const startedAt = new Date();

  const [logRow] = await db
    .insert(jobsLogTable)
    .values({ jobName, startedAt })
    .returning({ id: jobsLogTable.id });

  let checked = 0;
  let triggered = 0;
  let failed = 0;

  try {
    const due = await db
      .select({ id: trackersTable.id })
      .from(trackersTable)
      .where(
        and(
          eq(trackersTable.status, "active"),
          or(
            isNull(trackersTable.lastCheckedAt),
            lte(trackersTable.lastCheckedAt, cutoff),
          ),
        ),
      );

    logger.info({ count: due.length, jobName }, "Running scheduled price check");

    for (const row of due) {
      const r = await checkSingleTracker(row.id);
      checked++;
      if (r.triggered) triggered++;
      if (r.failed) failed++;
      await new Promise((res) => setTimeout(res, 600 + Math.random() * 600));
    }
  } finally {
    isRunning = false;
    if (logRow) {
      await db
        .update(jobsLogTable)
        .set({
          finishedAt: new Date(),
          trackersChecked: checked,
          trackersTriggered: triggered,
          trackersFailed: failed,
        })
        .where(eq(jobsLogTable.id, logRow.id));
    }
  }

  return { checked, triggered, failed };
}

let intervalHandle: NodeJS.Timeout | null = null;

export function startScheduler(): void {
  if (intervalHandle) return;
  const TWO_HOURS = 2 * 60 * 60 * 1000;

  setTimeout(() => {
    runScheduledCheck("startup").catch((err) =>
      logger.error({ err }, "Startup scheduled check failed"),
    );
  }, 30_000);

  intervalHandle = setInterval(() => {
    runScheduledCheck("interval").catch((err) =>
      logger.error({ err }, "Interval scheduled check failed"),
    );
  }, TWO_HOURS);

  logger.info("Price-check scheduler started (every 2 hours)");
}
