import {
  pgTable,
  uuid,
  text,
  numeric,
  timestamp,
  boolean,
  index,
} from "drizzle-orm/pg-core";

export const notificationsTable = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull(),
    trackerId: uuid("tracker_id").notNull(),
    title: text("title").notNull(),
    store: text("store").notNull(),
    imageUrl: text("image_url"),
    productUrl: text("product_url").notNull(),
    currency: text("currency").notNull().default("INR"),
    priceAtAlert: numeric("price_at_alert", {
      precision: 12,
      scale: 2,
    }).notNull(),
    targetPrice: numeric("target_price", {
      precision: 12,
      scale: 2,
    }).notNull(),
    originalPrice: numeric("original_price", {
      precision: 12,
      scale: 2,
    }).notNull(),
    savings: numeric("savings", { precision: 12, scale: 2 }).notNull(),
    emailSent: boolean("email_sent").notNull().default(false),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.sentAt)],
);

export type Notification = typeof notificationsTable.$inferSelect;
