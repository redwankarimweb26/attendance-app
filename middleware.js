import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const PUBLIC = ['/login', '/api/auth/login'];

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.includes(pathname)) return NextResponse.next();

  const token = req.cookies.get('att_session')?.value;
  let ok = false;
  if (token) {
    try {
      const s = new TextEncoder().encode(
        process.env.AUTH_SECRET || 'dev-only-secret-change-me-please-32chars'
      );
      await jwtVerify(token, s);
      ok = true;
    } catch {}
  }
  if (ok) return NextResponse.next();

  if (pathname.startsWith('/api/'))
    return NextResponse.json({ error: 'লগইন করুন' }, { status: 401 });
  return NextResponse.redirect(new URL('/login', req.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
