const TZ = 'Asia/Dhaka';

export const TRACK_START = Number(process.env.TRACK_START_HOUR ?? 10);
export const TRACK_END = Number(process.env.TRACK_END_HOUR ?? 22);
export const STALE_SECONDS = Number(process.env.STALE_SECONDS ?? 180);

export function todayDhaka(d = new Date()) {
  return d.toLocaleDateString('en-CA', { timeZone: TZ }); // YYYY-MM-DD
}

export function hourDhaka(d = new Date()) {
  return Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hour12: false }).format(d)
  ) % 24;
}

// true while location must stay ON (after check-in, between start and end hour)
export function inTrackingWindow(d = new Date()) {
  const h = hourDhaka(d);
  return h >= TRACK_START && h < TRACK_END;
}

export function canCheckOut(d = new Date()) {
  return hourDhaka(d) >= TRACK_END;
}
