import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { todayDhaka } from '@/lib/time';

export async function POST(req) {
  const { user, error } = await requireUser(['worker']);
  if (error) return error;
  const { status, lat, lng, accuracy } = await req.json().catch(() => ({}));

  const db = getDb();
  const att = db
    .prepare('SELECT id, check_out_at FROM attendance WHERE user_id=? AND day=?')
    .get(user.id, todayDhaka());
  if (!att || att.check_out_at) return Response.json({ ok: false, reason: 'not-active' });

  const st = status === 'off' ? 'off' : 'ok';
  if (st === 'ok' && (typeof lat !== 'number' || typeof lng !== 'number'))
    return Response.json({ error: 'bad location' }, { status: 400 });

  const last = db
    .prepare('SELECT status, at FROM pings WHERE attendance_id=? ORDER BY id DESC LIMIT 1')
    .get(att.id);
  const now = Date.now();
  // throttle: ignore same-status pings closer than 15s
  if (last && last.status === st && now - new Date(last.at).getTime() < 15000)
    return Response.json({ ok: true, skipped: true });

  db.prepare('INSERT INTO pings (attendance_id,user_id,status,lat,lng,accuracy,at) VALUES (?,?,?,?,?,?,?)')
    .run(att.id, user.id, st, st === 'ok' ? lat : null, st === 'ok' ? lng : null, accuracy ?? null, new Date(now).toISOString());
  return Response.json({ ok: true });
}
