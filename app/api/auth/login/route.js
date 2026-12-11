import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/db';
import { createSession } from '@/lib/auth';

const attempts = globalThis.__loginAttempts || (globalThis.__loginAttempts = new Map());

export async function POST(req) {
  const { username, password } = await req.json().catch(() => ({}));
  if (!username || !password)
    return Response.json({ error: 'ইউজারনেম ও পাসওয়ার্ড দিন' }, { status: 400 });

  const key = String(username).toLowerCase();
  const rec = attempts.get(key) || { n: 0, until: 0 };
  if (rec.until > Date.now())
    return Response.json({ error: 'অনেকবার ভুল হয়েছে, কিছুক্ষণ পরে চেষ্টা করুন' }, { status: 429 });

  const user = getDb().prepare('SELECT * FROM users WHERE username = ?').get(key);
  const ok = user && user.active && bcrypt.compareSync(String(password), user.password_hash);
  if (!ok) {
    rec.n += 1;
    if (rec.n >= 5) { rec.until = Date.now() + 5 * 60 * 1000; rec.n = 0; }
    attempts.set(key, rec);
    return Response.json({ error: 'ইউজারনেম বা পাসওয়ার্ড ভুল' }, { status: 401 });
  }
  attempts.delete(key);
  await createSession(user);
  return Response.json({ ok: true, role: user.role });
}
