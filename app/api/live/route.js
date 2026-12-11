import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { todayDhaka, inTrackingWindow, STALE_SECONDS } from '@/lib/time';

// Managers/owners see only workers who have checked in today
export async function GET() {
  const { error } = await requireUser(['owner', 'manager']);
  if (error) return error;
  const db = getDb();
  const rows = db.prepare(`
    SELECT a.id attendance_id, a.check_in_at, a.check_out_at, a.check_in_lat, a.check_in_lng,
           u.id user_id, u.name, u.username
    FROM attendance a JOIN users u ON u.id = a.user_id
    WHERE a.day = ? ORDER BY u.name`).all(todayDhaka());

  const lastOk = db.prepare("SELECT lat,lng,accuracy,at FROM pings WHERE attendance_id=? AND status='ok' ORDER BY id DESC LIMIT 1");
  const lastAny = db.prepare('SELECT status, at FROM pings WHERE attendance_id=? ORDER BY id DESC LIMIT 1');
  const win = inTrackingWindow();
  const now = Date.now();

  const workers = rows.map((r) => {
    const ok = lastOk.get(r.attendance_id);
    const any = lastAny.get(r.attendance_id);
    let state = 'done';
    if (!r.check_out_at) {
      const stale = any && now - new Date(any.at).getTime() > STALE_SECONDS * 1000;
      state = win && (any?.status === 'off' || stale) ? 'location_off' : 'working';
    }
    return {
      ...r,
      state,
      lat: ok?.lat ?? r.check_in_lat,
      lng: ok?.lng ?? r.check_in_lng,
      accuracy: ok?.accuracy ?? null,
      last_ok_at: ok?.at ?? r.check_in_at,
      last_ping_at: any?.at ?? null,
    };
  });

  // Workers with no attendance today (shown as absent, no location)
  const absent = db.prepare(`
    SELECT id user_id, name, username FROM users
    WHERE role='worker' AND active=1 AND id NOT IN (SELECT user_id FROM attendance WHERE day=?)
    ORDER BY name`).all(todayDhaka());

  return Response.json({ workers, absent, now: new Date().toISOString() });
}
