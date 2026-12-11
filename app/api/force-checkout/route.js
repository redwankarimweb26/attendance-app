import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function POST(req) {
  const { user, error } = await requireUser(['owner', 'manager']);
  if (error) return error;
  const { attendance_id } = await req.json().catch(() => ({}));
  const r = getDb()
    .prepare('UPDATE attendance SET check_out_at=?, forced_by=? WHERE id=? AND check_out_at IS NULL')
    .run(new Date().toISOString(), user.id, attendance_id);
  if (!r.changes) return Response.json({ error: 'পাওয়া যায়নি বা আগেই চেকআউট' }, { status: 404 });
  return Response.json({ ok: true });
}
