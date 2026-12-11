import { requireUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { todayDhaka, inTrackingWindow, canCheckOut, TRACK_START, TRACK_END } from '@/lib/time';

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  const att = getDb()
    .prepare('SELECT * FROM attendance WHERE user_id = ? AND day = ?')
    .get(user.id, todayDhaka());
  return Response.json({
    user,
    attendance: att || null,
    inWindow: inTrackingWindow(),
    canCheckOut: canCheckOut(),
    trackStart: TRACK_START,
    trackEnd: TRACK_END,
  });
}
