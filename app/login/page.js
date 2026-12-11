'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Login() {
  const router = useRouter();
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(d.error || 'সমস্যা হয়েছে');
    router.replace(d.role === 'worker' ? '/dashboard' : '/admin');
  }

  return (
    <div className="narrow" style={{ paddingTop: 60 }}>
      <div className="card">
        <h1>📍 হাজিরা সিস্টেম</h1>
        <p className="muted">শুধু অনুমোদিত কর্মীরা লগইন করতে পারবেন।</p>
        <form onSubmit={submit}>
          <label>ইউজারনেম</label>
          <input value={username} onChange={(e) => setU(e.target.value)} autoCapitalize="none" autoComplete="username" required />
          <label>পাসওয়ার্ড</label>
          <input type="password" value={password} onChange={(e) => setP(e.target.value)} autoComplete="current-password" required />
          {err && <div className="err">{err}</div>}
          <button style={{ width: '100%', marginTop: 14 }} disabled={busy}>{busy ? '...' : 'লগইন'}</button>
        </form>
      </div>
    </div>
  );
}
