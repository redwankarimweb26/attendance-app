import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { getDb } from './db';

const COOKIE = 'att_session';

function secret() {
  const s = process.env.AUTH_SECRET || 'dev-only-secret-change-me-please-32chars';
  return new TextEncoder().encode(s);
}

export async function createSession(user) {
  const token = await new SignJWT({ uid: user.id, role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIES !== '1',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

// Returns the active user from the DB (so deactivated users lose access instantly)
export async function getUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const user = getDb()
      .prepare('SELECT id, name, username, role, active FROM users WHERE id = ?')
      .get(payload.uid);
    if (!user || !user.active) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireUser(roles) {
  const user = await getUser();
  if (!user) return { error: Response.json({ error: 'লগইন করুন' }, { status: 401 }) };
  if (roles && !roles.includes(user.role))
    return { error: Response.json({ error: 'অনুমতি নেই' }, { status: 403 }) };
  return { user };
}

export const SECRET_BYTES = secret;
export const COOKIE_NAME = COOKIE;
