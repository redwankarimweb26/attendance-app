'use client';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Nav from '@/components/Nav';
import { fmtTime, ago } from '@/lib/format';

const Map = dynamic(() => import('@/components/Map'), { ssr: false, loading: () => <div className="mapbox" /> });
const BADGE = { working: 'কাজে আছেন', location_off: 'লোকেশন বন্ধ', done: 'ছুটি হয়েছে' };
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

export default function Admin() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [live, setLive] = useState({ workers: [], absent: [], now: null });
  const [sel, setSel] = useState(null);
  const [trail, setTrail] = useState([]);
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [rows, setRows] = useState([]);

  const loadLive = useCallback(async () => {
    const r = await fetch('/api/live');
    if (r.status === 401) return router.replace('/login');
    if (r.status === 403) return router.replace('/dashboard');
    setLive(await r.json());
  }, [router]);

  useEffect(() => {
    fetch('/api/me').then((r) => r.json()).then((d) => d.user && setMe(d.user));
    loadLive();
    const t = setInterval(loadLive, 15000);
    return () => clearInterval(t);
  }, [loadLive]);

  const loadHistory = useCallback(async () => {
    const r = await fetch(`/api/history?from=${from}&to=${to}`);
    if (r.ok) setRows((await r.json()).rows);
  }, [from, to]);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  async function showTrail(w) {
    setSel(w.user_id);
    const r = await fetch(`/api/trail?attendance_id=${w.attendance_id}`);
    if (r.ok) setTrail((await r.json()).pings);
  }

  async function force(id) {
    if (!confirm('এই কর্মীর চেকআউট করবেন?')) return;
    await fetch('/api/force-checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ attendance_id: id }) });
    loadLive(); loadHistory();
  }

  const nowMs = live.now ? new Date(live.now).getTime() : Date.now();
  const counts = {
    working: live.workers.filter((w) => w.state === 'working').length,
    off: live.workers.filter((w) => w.state === 'location_off').length,
    done: live.workers.filter((w) => w.state === 'done').length,
  };

  return (
    <>
      <Nav name={me?.name || ''} role={me?.role || 'manager'} />
      <div className="wrap">
        <div className="card">
          <b>আজ:</b> কাজে {counts.working.toLocaleString('bn-BD')} · লোকেশন বন্ধ {counts.off.toLocaleString('bn-BD')} · ছুটি {counts.done.toLocaleString('bn-BD')} · অনুপস্থিত {live.absent.length.toLocaleString('bn-BD')}
          <span className="muted"> (প্রতি ১৫ সেকেন্ডে আপডেট হয়)</span>
        </div>

        <div className="grid">
          <Map workers={live.workers} selectedId={sel} trail={trail} onSelect={(id) => setSel(id)} />
          <div className="list">
            {live.workers.length === 0 && <p className="muted">আজ এখনো কেউ হাজিরা দেননি।</p>}
            {live.workers.map((w) => (
              <div key={w.user_id} className={'item' + (sel === w.user_id ? ' sel' : '')} onClick={() => showTrail(w)}>
                <b>{w.name}</b> <span className={'badge b-' + w.state}>{BADGE[w.state]}</span>
                <div className="muted">
                  হাজিরা {fmtTime(w.check_in_at)}{w.check_out_at ? ` · ছুটি ${fmtTime(w.check_out_at)}` : ''}
                  {w.state !== 'done' && <><br />শেষ লোকেশন {ago(w.last_ok_at, nowMs)}</>}
                </div>
                {w.state !== 'done' && (
                  <button className="small secondary" style={{ marginTop: 6 }} onClick={(e) => { e.stopPropagation(); force(w.attendance_id); }}>জোর করে চেকআউট</button>
                )}
              </div>
            ))}
            {live.absent.length > 0 && (
              <>
                <h3 style={{ marginTop: 14 }}>এখনো হাজিরা দেননি</h3>
                {live.absent.map((w) => (
                  <div key={w.user_id} className="item" style={{ cursor: 'default' }}>
                    {w.name} <span className="badge b-absent">অনুপস্থিত</span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        <div className="card" style={{ marginTop: 16 }}>
          <h2>হাজিরার রেকর্ড</h2>
          <div className="row" style={{ maxWidth: 480, marginBottom: 12 }}>
            <div><label>থেকে</label><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
            <div><label>পর্যন্ত</label><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
          </div>
          <div className="scroll-x">
            <table>
              <thead><tr><th>তারিখ</th><th>নাম</th><th>হাজিরা</th><th>চেকআউট</th><th>লোকেশন বন্ধ হয়েছে</th><th>ম্যাপ</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.day}</td><td>{r.name}</td><td>{fmtTime(r.check_in_at)}</td>
                    <td>{fmtTime(r.check_out_at)}{r.forced_by ? ' (জোরপূর্বক)' : ''}</td>
                    <td>{r.off_count ? `${r.off_count.toLocaleString('bn-BD')} বার` : '—'}</td>
                    <td><a target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${r.check_in_lat}&mlon=${r.check_in_lng}#map=17/${r.check_in_lat}/${r.check_in_lng}`}>হাজিরার স্থান</a></td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={6} className="muted">কোনো রেকর্ড নেই</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
