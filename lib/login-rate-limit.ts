import { createHmac } from 'node:crypto';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

const MAX_ATTEMPTS = 10;
const WINDOW_SECONDS = 600;

// Use a keyed digest so account identifiers are not stored in plaintext.
// PostgreSQL performs the increment atomically across server instances.
export async function checkLoginRateLimit(scope: 'email' | 'prn', identifier: string): Promise<NextResponse | null> {
  const secret = process.env.AUTH_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('Authentication configuration unavailable');
  }
  const key = createHmac('sha256', secret).update('login-rate-limit:' + scope + ':' + identifier).digest('hex');
  const rows = await prisma.$queryRaw<Array<{ count: number; retryAfter: number }>>`
    INSERT INTO "LoginRateLimit" ("key", "count", "expiresAt")
    VALUES (${key}, 1, CURRENT_TIMESTAMP + make_interval(secs => ${WINDOW_SECONDS}::int))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "LoginRateLimit"."expiresAt" <= CURRENT_TIMESTAMP THEN 1
        ELSE LEAST("LoginRateLimit"."count" + 1, ${MAX_ATTEMPTS + 1}) END,
      "expiresAt" = CASE WHEN "LoginRateLimit"."expiresAt" <= CURRENT_TIMESTAMP
        THEN CURRENT_TIMESTAMP + make_interval(secs => ${WINDOW_SECONDS}::int)
        ELSE "LoginRateLimit"."expiresAt" END
    RETURNING "count", GREATEST(1, CEIL(EXTRACT(EPOCH FROM ("expiresAt" - CURRENT_TIMESTAMP))))::int AS "retryAfter"
  `;
  const row = rows[0];
  if (!row) throw new Error('Login rate limit unavailable');
  if (row.count <= MAX_ATTEMPTS) return null;
  return NextResponse.json({ error: 'Too many login attempts. Try again later.' }, {
    status: 429,
    headers: { 'Retry-After': String(row.retryAfter), 'Cache-Control': 'no-store' },
  });
}
