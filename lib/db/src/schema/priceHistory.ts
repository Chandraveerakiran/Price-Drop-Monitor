import {
  pgTable,
  uuid,
  numeric,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

export const priceHistoryTable = pgTable(
  "price_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    trackerId: uuid("tracker_id").notNull(),
    price: numeric("price", { precision: 12, scale: 2 }).notNull(),
    checkedAt: timestamp("checked_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("price_history_tracker_idx").on(t.trackerId, t.checkedAt)],
);

export type PriceHistory = typeof priceHistoryTable.$inferSelect;
