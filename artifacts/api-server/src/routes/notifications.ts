import { Router, type IRouter } from "express";
import { db, notificationsTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { requireAuth, asAuthed } from "../lib/auth";
import { serializeNotification } from "../lib/serializers";

const router: IRouter = Router();

router.get("/notifications", requireAuth, async (req, res) => {
  const userId = asAuthed(req).userId;
  const rows = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, userId))
    .orderBy(desc(notificationsTable.sentAt))
    .limit(100);
  res.json(rows.map(serializeNotification));
});

export default router;
