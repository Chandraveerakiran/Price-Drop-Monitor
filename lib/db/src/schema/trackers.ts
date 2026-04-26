import {
  pgTable,
  text,
  timestamp,
  numeric,
  uuid,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const trackersTable = pgTable(
  "trackers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull(),
    store: text("store").notNull(),
    title: text("title").notNull(),
    nickname: text("nickname"),
    imageUrl: text("image_url"),
    productUrl: text("product_url").notNull(),
    productKey: text("product_key").notNull(),
    currency: text("currency").notNull().default("INR"),
    originalPrice: numeric("original_price", {
      precision: 12,
      scale: 2,
    }).notNull(),
    currentPrice: numeric("current_price", {
      precision: 12,
      scale: 2,
    }).notNull(),
    targetPrice: numeric("target_price", {
      precision: 12,
      scale: 2,
    }).notNull(),
    status: text("status").notNull().default("active"),
    lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
    lastError: text("last_error"),
    triggeredAt: timestamp("triggered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("trackers_user_id_idx").on(t.userId),
    uniqueIndex("trackers_user_product_uniq").on(t.userId, t.productKey),
  ],
);

export type Tracker = typeof trackersTable.$inferSelect;
export type InsertTracker = typeof trackersTable.$inferInsert;
