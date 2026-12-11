'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Nav({ name, role }) {
  const router = useRouter();
  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }
  const roleBn = { owner: 'মালিক', manager: 'ম্যানেজার', worker: 'কর্মী' }[role];
  return (
    <div className="nav">
      <div className="wrap">
        <b>📍 হাজিরা</b>
        {role !== 'worker' && <Link href="/admin">লাইভ ম্যাপ</Link>}
        {role !== 'worker' && <Link href="/admin/users">কর্মী তালিকা</Link>}
        <span className="sp" />
        <span className="muted">{name} ({roleBn})</span>
        <button className="secondary small" onClick={logout}>লগআউট</button>
      </div>
    </div>
  );
}
