'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Nav from '@/components/Nav';

const ROLE = { owner: 'মালিক', manager: 'ম্যানেজার', worker: 'কর্মী' };
const send = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export default function Users() {
  const router = useRouter();
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);
  const [f, setF] = useState({ name: '', username: '', password: '', role: 'worker' });
  const [msg, setMsg] = useState({ t: '', ok: false });

  const load = useCallback(async () => {
    const m = await fetch('/api/me');
    if (m.status === 401) return router.replace('/login');
    const md = await m.json();
    if (md.user.role === 'worker') return router.replace('/dashboard');
    setMe(md.user);
    const r = await fetch('/api/users');
    if (r.ok) setUsers((await r.json()).users);
  }, [router]);
  useEffect(() => { load(); }, [load]);

  async function add(e) {
    e.preventDefault();
    const r = await fetch('/api/users', send('POST', f));
    const d = await r.json();
    if (!r.ok) return setMsg({ t: d.error, ok: false });
    setMsg({ t: 'যোগ হয়েছে ✅', ok: true });
    setF({ name: '', username: '', password: '', role: 'worker' });
    load();
  }
  async function toggle(u) {
    await fetch('/api/users', send('PATCH', { id: u.id, active: !u.active }));
    load();
  }
  async function reset(u) {
    const password = prompt(`${u.name} এর নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর):`);
    if (!password) return;
    const r = await fetch('/api/users', send('PATCH', { id: u.id, password }));
    const d = await r.json();
    alert(r.ok ? 'পাসওয়ার্ড বদলানো হয়েছে' : d.error);
  }

  const isOwner = me?.role === 'owner';
  return (
    <>
      <Nav name={me?.name || ''} role={me?.role || 'manager'} />
      <div className="wrap">
        {isOwner && (
          <div className="card">
            <h2>নতুন কর্মী / ম্যানেজার যোগ করুন</h2>
            <p className="muted">কেউ নিজে অ্যাকাউন্ট খুলতে পারবে না — শুধু আপনি যোগ করলেই লগইন করতে পারবে।</p>
            <form onSubmit={add}>
              <div className="row">
                <div><label>নাম</label><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
                <div><label>ইউজারনেম</label><input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} autoCapitalize="none" required /></div>
                <div><label>পাসওয়ার্ড</label><input value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></div>
                <div><label>ভূমিকা</label>
                  <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
                    <option value="worker">কর্মী</option><option value="manager">ম্যানেজার</option>
                  </select>
                </div>
              </div>
              {msg.t && <div className={msg.ok ? 'ok' : 'err'}>{msg.t}</div>}
              <button style={{ marginTop: 12 }}>যোগ করুন</button>
            </form>
          </div>
        )}
        <div className="card">
          <h2>সবার তালিকা</h2>
          <div className="scroll-x">
            <table>
              <thead><tr><th>নাম</th><th>ইউজারনেম</th><th>ভূমিকা</th><th>অবস্থা</th>{isOwner && <th></th>}</tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td><td>{u.username}</td><td>{ROLE[u.role]}</td>
                    <td>{u.active ? 'সচল' : 'বন্ধ'}</td>
                    {isOwner && (
                      <td>
                        <button className="small secondary" onClick={() => reset(u)}>পাসওয়ার্ড বদল</button>{' '}
                        {u.id !== me.id && <button className={'small ' + (u.active ? 'danger' : '')} onClick={() => toggle(u)}>{u.active ? 'বন্ধ করুন' : 'চালু করুন'}</button>}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
