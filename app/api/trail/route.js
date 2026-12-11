import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET(req) {
  const { error } = await requireUser(['owner', 'manager']);
  if (error) return error;
  const id = Number(new URL(req.url).searchParams.get('attendance_id'));
  if (!id) return Response.json({ error: 'attendance_id লাগবে' }, { status: 400 });
  const pings = getDb()
    .prepare('SELECT status, lat, lng, accuracy, at FROM pings WHERE attendance_id=? ORDER BY id')
    .all(id);
  return Response.json({ pings });
}
