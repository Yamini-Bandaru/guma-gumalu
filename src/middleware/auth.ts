import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { count, eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { adminUsers } from '../db/schema.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminRecord?: {
    id: number;
    email: string;
    name: string;
    role: string;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing bearer token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const email = (req.user.email ?? '').trim().toLowerCase();
  const uid = req.user.uid;
  const displayName = (req.user.name as string | undefined) ?? 'Restaurant Owner';

  if (!email) {
    res.status(403).json({ error: 'Forbidden: Account email is required for admin access.' });
    return;
  }

  try {
    const envAllowlist = (process.env['ADMIN_EMAILS'] ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    const existing = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, email))
      .limit(1);

    if (existing.length > 0) {
      const record = existing[0];
      if (!record.uid) {
        await db
          .update(adminUsers)
          .set({ uid, name: displayName })
          .where(eq(adminUsers.id, record.id));
      }
      req.adminRecord = {
        id: record.id,
        email: record.email,
        name: record.name,
        role: record.role,
      };
      next();
      return;
    }

    const totalAdmins = await db.select({ value: count() }).from(adminUsers);
    const isBootstrap = (totalAdmins[0]?.value ?? 0) === 0;

    if (isBootstrap || envAllowlist.includes(email)) {
      const inserted = await db
        .insert(adminUsers)
        .values({
          uid,
          email,
          name: displayName,
          role: 'owner',
        })
        .onConflictDoUpdate({
          target: adminUsers.email,
          set: { uid, name: displayName },
        })
        .returning();
      req.adminRecord = {
        id: inserted[0].id,
        email: inserted[0].email,
        name: inserted[0].name,
        role: inserted[0].role,
      };
      next();
      return;
    }

    res.status(403).json({
      error: `Access denied for ${email}. Only authorized restaurant admins can access the Admin Dashboard.`,
    });
  } catch (error) {
    console.error('Admin verification error:', error);
    res.status(500).json({ error: 'Unable to verify admin permissions.' });
  }
};
