import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { todayDhaka, hourDhaka, TRACK_END } from '@/lib/time';

export async function POST(req) {
  const { user, error } = await requireUser(['worker']);
  if (error) return error;
  const { lat, lng, accuracy } = await req.json().catch(() => ({}));
  if (typeof lat !== 'number' || typeof lng !== 'number')
    return Response.json({ error: 'লোকেশন ছাড়া হাজিরা দেওয়া যাবে না' }, { status: 400 });
  if (hourDhaka() >= TRACK_END)
    return Response.json({ error: 'আজকের হাজিরার সময় শেষ' }, { status: 400 });

  const db = getDb();
  const day = todayDhaka();
  if (db.prepare('SELECT 1 FROM attendance WHERE user_id=? AND day=?').get(user.id, day))
    return Response.json({ error: 'আজ আপনি আগেই হাজিরা দিয়েছেন' }, { status: 409 });

  const now = new Date().toISOString();
  const r = db
    .prepare('INSERT INTO attendance (user_id, day, check_in_at, check_in_lat, check_in_lng) VALUES (?,?,?,?,?)')
    .run(user.id, day, now, lat, lng);
  db.prepare('INSERT INTO pings (attendance_id,user_id,status,lat,lng,accuracy,at) VALUES (?,?,?,?,?,?,?)')
    .run(r.lastInsertRowid, user.id, 'ok', lat, lng, accuracy ?? null, now);
  return Response.json({ ok: true });
}
