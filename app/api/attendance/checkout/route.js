import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { todayDhaka, canCheckOut, TRACK_END } from '@/lib/time';

export async function POST(req) {
  const { user, error } = await requireUser(['worker']);
  if (error) return error;
  if (!canCheckOut())
    return Response.json({ error: `ছুটির সময় (রাত ${TRACK_END - 12}টা) এর আগে চেকআউট করা যাবে না` }, { status: 403 });

  const { lat, lng } = await req.json().catch(() => ({}));
  const db = getDb();
  const att = db
    .prepare('SELECT id, check_out_at FROM attendance WHERE user_id=? AND day=?')
    .get(user.id, todayDhaka());
  if (!att) return Response.json({ error: 'আজ হাজিরা দেননি' }, { status: 400 });
  if (att.check_out_at) return Response.json({ error: 'আগেই চেকআউট হয়েছে' }, { status: 409 });

  db.prepare('UPDATE attendance SET check_out_at=?, check_out_lat=?, check_out_lng=? WHERE id=?')
    .run(new Date().toISOString(), typeof lat === 'number' ? lat : null, typeof lng === 'number' ? lng : null, att.id);
  return Response.json({ ok: true });
}
