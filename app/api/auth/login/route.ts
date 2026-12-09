import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { checkLoginRateLimit } from '@/lib/login-rate-limit';
import { verifyPassword, createToken, getTokenName, getCookieOptions, normalizeEmail, isValidEmail } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    const { email, password } = body as { email?: string; password?: string };

    if (typeof email !== 'string' || !email.trim() || email.length > 100 || typeof password !== 'string' || !password || new TextEncoder().encode(password).length > 72) {
      return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
    }

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 });
    }

    const normalizedEmail = normalizeEmail(email);
    const limited = await checkLoginRateLimit('email', normalizedEmail);
    if (limited) return limited;
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const token = await createToken({ sub: user.id, email: user.email, role: user.role, name: user.name });

    const response = NextResponse.json({ ok: true, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    response.cookies.set(getTokenName(), token, getCookieOptions());
    return response;
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}