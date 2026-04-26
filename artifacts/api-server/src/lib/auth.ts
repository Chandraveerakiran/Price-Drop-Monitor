import type { Request, Response, NextFunction } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface AuthenticatedRequest extends Request {
  userId: string;
  userEmail: string | null;
  userFirstName: string | null;
}

export function asAuthed(req: Request): AuthenticatedRequest {
  return req as unknown as AuthenticatedRequest;
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const auth = getAuth(req);
    const userId = auth?.sessionClaims?.["userId"] as string | undefined ||
      auth?.userId;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    let email: string | null = null;
    let firstName: string | null = null;

    try {
      const user = await clerkClient.users.getUser(userId);
      email = user.primaryEmailAddress?.emailAddress ?? null;
      firstName = user.firstName ?? null;
    } catch (err) {
      req.log.warn({ err, userId }, "Failed to fetch Clerk user");
    }

    await db
      .insert(usersTable)
      .values({ id: userId, email, firstName })
      .onConflictDoUpdate({
        target: usersTable.id,
        set: { email, firstName },
      });

    const authedReq = req as AuthenticatedRequest;
    authedReq.userId = userId;
    authedReq.userEmail = email;
    authedReq.userFirstName = firstName;

    next();
  } catch (err) {
    req.log.error({ err }, "Auth middleware error");
    res.status(500).json({ error: "Auth error" });
  }
}

export async function getUserContact(
  userId: string,
): Promise<{ email: string | null; firstName: string | null }> {
  const rows = await db
    .select({ email: usersTable.email, firstName: usersTable.firstName })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  if (rows.length > 0 && rows[0]?.email) {
    return { email: rows[0].email, firstName: rows[0].firstName };
  }
  try {
    const user = await clerkClient.users.getUser(userId);
    const email = user.primaryEmailAddress?.emailAddress ?? null;
    const firstName = user.firstName ?? null;
    if (email) {
      await db
        .insert(usersTable)
        .values({ id: userId, email, firstName })
        .onConflictDoUpdate({
          target: usersTable.id,
          set: { email, firstName },
        });
    }
    return { email, firstName };
  } catch {
    return { email: null, firstName: null };
  }
}
