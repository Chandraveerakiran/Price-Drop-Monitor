import type { Tracker, Notification } from "@workspace/db";

export function serializeTracker(t: Tracker) {
  return {
    id: t.id,
    userId: t.userId,
    store: t.store,
    title: t.title,
    nickname: t.nickname,
    imageUrl: t.imageUrl,
    productUrl: t.productUrl,
    currency: t.currency,
    originalPrice: Number(t.originalPrice),
    currentPrice: Number(t.currentPrice),
    targetPrice: Number(t.targetPrice),
    status: t.status,
    lastCheckedAt: t.lastCheckedAt ? t.lastCheckedAt.toISOString() : null,
    lastError: t.lastError,
    triggeredAt: t.triggeredAt ? t.triggeredAt.toISOString() : null,
    createdAt: t.createdAt.toISOString(),
  };
}

export function serializeNotification(n: Notification) {
  return {
    id: n.id,
    trackerId: n.trackerId,
    title: n.title,
    store: n.store,
    imageUrl: n.imageUrl,
    productUrl: n.productUrl,
    currency: n.currency,
    priceAtAlert: Number(n.priceAtAlert),
    targetPrice: Number(n.targetPrice),
    originalPrice: Number(n.originalPrice),
    savings: Number(n.savings),
    emailSent: n.emailSent,
    sentAt: n.sentAt.toISOString(),
  };
}
