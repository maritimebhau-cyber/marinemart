'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Anchor, ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';

type LoginProps = { mode: 'admin'; onLogin: () => Promise<void> } | { mode: 'subadmin' };

export default function Login(props: LoginProps) {
  const [staff, setStaff] = useState(false);
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const subadmin = props.mode === 'subadmin';

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    if (subadmin && String(body.username).trim().toLowerCase() !== 'subadmin') {
      setMessage('Use the subadmin username here. For other accounts, go to Admin sign in.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const result = await fetch('/api/admin/session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!result.ok) setMessage((await result.json()).error);
      else if (props.mode === 'admin') await props.onLogin();
      else window.location.replace('/admin');
    } catch {
      setMessage('Could not connect. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-svh place-items-center bg-gradient-to-br from-[#0b233a] via-[#102e49] to-[#0a474c] px-5 py-10">
      <section aria-labelledby="login-title" className="w-full max-w-md rounded-2xl bg-white p-7 shadow-xl sm:p-10">
        <Link href="/" className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight">
          <span className="grid size-9 place-items-center rounded-xl bg-teal-100 text-teal-800"><Anchor size={23} /></span>
          MarineMart
        </Link>
        <h1 id="login-title" className="mb-2 mt-8 text-2xl font-bold tracking-tight">
          {staff ? 'Staff' : subadmin ? 'Sub Admin' : 'Admin'} sign in
        </h1>
        <p className="mb-6 text-sm leading-6 text-slate-600">
          {staff ? 'Use your staff email address and password.'
            : subadmin ? 'Sign in to manage buyers, sellers, products, orders and leads.'
              : 'Use your Super Admin or Admin username and password.'}
        </p>
        <form key={staff ? 'email' : 'username'} className="space-y-5" onSubmit={signIn} method="post">
          {staff
            ? <label className="mm-field">Email address<input type="email" autoComplete="username" name="email" required /></label>
            : <label className="mm-field">Username<input autoComplete="username" name="username" autoCapitalize="none"
                spellCheck={false} defaultValue={subadmin ? 'subadmin' : ''} required /></label>}
          <div className="mm-field">
            <label htmlFor="login-password">Password</label>
            <div className="relative">
              <input id="login-password" className="!pr-12" name="password" type={visible ? 'text' : 'password'}
                autoComplete="current-password" required />
              <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
                onClick={() => setVisible(!visible)} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-slate-500 hover:text-teal-700">
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
          <button disabled={busy} type="submit" className="mm-primary w-full">
            {busy ? <>Signing in… <LoaderCircle className="animate-spin" size={16} /></> : <>Sign in <ArrowRight size={16} /></>}
          </button>
        </form>
        <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-5 text-sm font-semibold text-teal-700">
          {subadmin
            ? <Link href="/admin" className="inline-flex items-center gap-2 hover:underline"><ArrowLeft size={16} />Back to Admin sign in</Link>
            : <>
              <Link href="/subadmin/login" className="hover:underline">Sub Admin sign-in</Link>
              <button disabled={busy} onClick={() => {
                setStaff(!staff);
                setVisible(false);
                setMessage('');
              }} className="hover:underline">{staff ? 'Admin sign-in' : 'Staff sign-in'}</button>
            </>}
        </div>
      </section>
    </div>
  );
}
