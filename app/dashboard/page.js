'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Nav from '@/components/Nav';
import { fmtTime } from '@/lib/format';

const post = (url, body) =>
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });

function getPos(opts = {}) {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0, ...opts })
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [locOff, setLocOff] = useState(false);
  const lastPos = useRef(null);
  const lastErr = useRef(null);

  const load = useCallback(async () => {
    const r = await fetch('/api/me');
    if (r.status === 401) return router.replace('/login');
    const d = await r.json();
    if (d.user.role !== 'worker') return router.replace('/admin');
    setMe(d);
  }, [router]);

  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);

  const active = !!me?.attendance && !me.attendance.check_out_at;
  const mustTrack = active && me?.inWindow;

  // Continuous tracking while checked in
  useEffect(() => {
    if (!active || !('geolocation' in navigator)) return;
    let wake;
    (async () => { try { wake = await navigator.wakeLock?.request('screen'); } catch {} })();

    const id = navigator.geolocation.watchPosition(
      (p) => { lastPos.current = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, t: Date.now() }; lastErr.current = null; setLocOff(false); },
      (e) => { lastErr.current = e; setLocOff(true); },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );

    const send = async () => {
      const p = lastPos.current;
      const stale = !p || Date.now() - p.t > 120000;
      if (lastErr.current || stale) {
        await post('/api/attendance/ping', { status: 'off' }).catch(() => {});
        // try to recover
        try { const q = await getPos(); lastPos.current = { lat: q.coords.latitude, lng: q.coords.longitude, accuracy: q.coords.accuracy, t: Date.now() }; lastErr.current = null; setLocOff(false); } catch (e) { lastErr.current = e; setLocOff(true); }
      } else {
        await post('/api/attendance/ping', { status: 'ok', lat: p.lat, lng: p.lng, accuracy: p.accuracy }).catch(() => {});
      }
    };
    const iv = setInterval(send, 30000);
    const vis = () => { if (document.visibilityState === 'visible') send(); };
    document.addEventListener('visibilitychange', vis);
    return () => { navigator.geolocation.clearWatch(id); clearInterval(iv); document.removeEventListener('visibilitychange', vis); try { wake?.release(); } catch {} };
  }, [active]);

  async function checkIn() {
    setBusy(true); setMsg('');
    try {
      const p = await getPos();
      const r = await post('/api/attendance/checkin', { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy });
      const d = await r.json();
      if (!r.ok) setMsg(d.error); else await load();
    } catch {
      setMsg('লোকেশন চালু করে "Allow" দিন, তারপর আবার চেষ্টা করুন।');
    }
    setBusy(false);
  }

  async function checkOut() {
    setBusy(true); setMsg('');
    let body = {};
    try { const p = await getPos(); body = { lat: p.coords.latitude, lng: p.coords.longitude }; } catch {}
    const r = await post('/api/attendance/checkout', body);
    const d = await r.json();
    if (!r.ok) setMsg(d.error); else await load();
    setBusy(false);
  }

  if (!me) return <div className="narrow">লোড হচ্ছে...</div>;
  const a = me.attendance;
  const closeLabel = `রাত ${me.trackEnd - 12}টা`;

  return (
    <>
      <Nav name={me.user.name} role="worker" />
      {mustTrack && locOff && (
        <div className="overlay">
          <h2>⚠️ লোকেশন বন্ধ আছে</h2>
          <p>ডিউটি চলাকালীন ({closeLabel} পর্যন্ত) লোকেশন চালু রাখতে হবে।<br />ফোনের লোকেশন অন করুন এবং ব্রাউজারে "Allow" দিন। ম্যানেজার ও মালিক এই তথ্য দেখতে পাচ্ছেন।</p>
          <button onClick={async () => { try { const q = await getPos(); lastPos.current = { lat: q.coords.latitude, lng: q.coords.longitude, accuracy: q.coords.accuracy, t: Date.now() }; lastErr.current = null; setLocOff(false); } catch {} }}>আবার চেষ্টা করুন</button>
        </div>
      )}
      <div className="narrow">
        <div className="card">
          <div className="muted">আজকের হাজিরা</div>
          {!a && (
            <>
              <p className="big">এখনো হাজিরা দেননি</p>
              <button className="bigbtn" onClick={checkIn} disabled={busy}>{busy ? 'অপেক্ষা করুন...' : '✅ হাজিরা দিন'}</button>
              <p className="muted">হাজিরা দিলে আপনার লোকেশন ম্যানেজার ও মালিক দেখতে পাবেন, এবং {closeLabel} পর্যন্ত লোকেশন চালু রাখতে হবে।</p>
            </>
          )}
          {a && (
            <>
              <p className="big">✅ হাজিরা: {fmtTime(a.check_in_at)}</p>
              {!a.check_out_at ? (
                <>
                  <p className="ok">📡 আপনার লোকেশন লাইভ শেয়ার হচ্ছে। এই পেজ খোলা রাখুন।</p>
                  <button className="bigbtn danger" onClick={checkOut} disabled={busy || !me.canCheckOut}>🏁 ছুটি / চেকআউট</button>
                  {!me.canCheckOut && <p className="muted">চেকআউট করা যাবে {closeLabel} এর পর।</p>}
                </>
              ) : (
                <p className="big">🏁 চেকআউট: {fmtTime(a.check_out_at)} — আজকের কাজ শেষ। লোকেশন শেয়ার বন্ধ।</p>
              )}
            </>
          )}
          {msg && <div className="err">{msg}</div>}
        </div>
      </div>
    </>
  );
}
