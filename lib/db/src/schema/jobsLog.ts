import { pgTable, uuid, text, timestamp, integer } from "drizzle-orm/pg-core";

export const jobsLogTable = pgTable("jobs_log", {
  id: uuid("id").defaultRandom().primaryKey(),
  jobName: text("job_name").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  trackersChecked: integer("trackers_checked").notNull().default(0),
  trackersTriggered: integer("trackers_triggered").notNull().default(0),
  trackersFailed: integer("trackers_failed").notNull().default(0),
  notes: text("notes"),
});

export type JobLog = typeof jobsLogTable.$inferSelect;
