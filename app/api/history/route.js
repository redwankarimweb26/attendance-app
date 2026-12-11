import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { todayDhaka } from '@/lib/time';

export async function GET(req) {
  const { error } = await requireUser(['owner', 'manager']);
  if (error) return error;
  const { searchParams } = new URL(req.url);
  const from = searchParams.get('from') || todayDhaka();
  const to = searchParams.get('to') || from;
  const rows = getDb().prepare(`
    SELECT a.id, a.day, a.check_in_at, a.check_out_at, a.check_in_lat, a.check_in_lng,
           a.check_out_lat, a.check_out_lng, a.forced_by, u.name, u.username,
           (SELECT COUNT(*) FROM pings p WHERE p.attendance_id=a.id AND p.status='off') AS off_count
    FROM attendance a JOIN users u ON u.id=a.user_id
    WHERE a.day BETWEEN ? AND ? ORDER BY a.day DESC, u.name`).all(from, to);
  return Response.json({ rows });
}
