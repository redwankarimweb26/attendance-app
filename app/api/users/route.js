import bcrypt from 'bcryptjs';
import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET() {
  const { error } = await requireUser(['owner', 'manager']);
  if (error) return error;
  const users = getDb()
    .prepare('SELECT id, name, username, role, active, created_at FROM users ORDER BY role, name')
    .all();
  return Response.json({ users });
}

// Only the owner can add users: nobody can sign up on their own
export async function POST(req) {
  const { error } = await requireUser(['owner']);
  if (error) return error;
  const { name, username, password, role } = await req.json().catch(() => ({}));
  if (!name || !username || !password || !['manager', 'worker'].includes(role))
    return Response.json({ error: 'সব ঘর পূরণ করুন' }, { status: 400 });
  if (String(password).length < 6)
    return Response.json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' }, { status: 400 });
  try {
    getDb()
      .prepare('INSERT INTO users (name, username, password_hash, role) VALUES (?,?,?,?)')
      .run(String(name).trim(), String(username).trim().toLowerCase(), bcrypt.hashSync(String(password), 10), role);
  } catch {
    return Response.json({ error: 'এই ইউজারনেম আগে থেকেই আছে' }, { status: 409 });
  }
  return Response.json({ ok: true });
}

export async function PATCH(req) {
  const { user, error } = await requireUser(['owner']);
  if (error) return error;
  const { id, active, password } = await req.json().catch(() => ({}));
  const db = getDb();
  const target = db.prepare('SELECT id, role FROM users WHERE id=?').get(id);
  if (!target) return Response.json({ error: 'ইউজার নেই' }, { status: 404 });
  if (target.id === user.id && active === false)
    return Response.json({ error: 'নিজেকে বন্ধ করা যাবে না' }, { status: 400 });
  if (typeof active === 'boolean') db.prepare('UPDATE users SET active=? WHERE id=?').run(active ? 1 : 0, id);
  if (password) {
    if (String(password).length < 6)
      return Response.json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' }, { status: 400 });
    db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(bcrypt.hashSync(String(password), 10), id);
  }
  return Response.json({ ok: true });
}
