'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Anchor, ArrowLeft, ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';

type LoginProps = { mode: 'admin'; onLogin: () => Promise<void> } | { mode: 'superadmin' | 'subadmin' };

export default function Login(props: LoginProps) {
  const [staff, setStaff] = useState(false);
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const subadmin = props.mode === 'subadmin';
  const superadmin = props.mode === 'superadmin';

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    const username = String(body.username || '').trim().toLowerCase();
    if (subadmin && username !== 'subadmin') {
      setMessage('Use the subadmin username here. For other accounts, choose their sign-in page.');
      return;
    }
    if (superadmin && username !== 'superadmin') {
      setMessage('Use the superadmin username here. For other accounts, choose their sign-in page.');
      return;
    }
    if (props.mode === 'admin' && !staff && username !== 'admin') {
      setMessage('Use the admin username here. Super Admin and Sub Admin have separate sign-in pages.');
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
          {staff ? 'Staff' : subadmin ? 'Sub Admin' : superadmin ? 'Super Admin' : 'Admin'} sign in
        </h1>
        <p className="mb-6 text-sm leading-6 text-slate-600">
          {staff ? 'Use your staff email address and password.'
            : subadmin ? 'Sign in to work only in the areas assigned to your account.'
              : superadmin ? 'Sign in with the owner account for full control of the admin workspace.'
                : 'Sign in with the Admin account, or open the dedicated Super Admin page.'}
        </p>
        <form key={staff ? 'email' : 'username'} className="space-y-5" onSubmit={signIn} method="post">
          {staff
            ? <label className="mm-field">Email address<input type="email" autoComplete="username" name="email" required /></label>
            : <label className="mm-field">Username<input autoComplete="username" name="username" autoCapitalize="none"
                spellCheck={false} defaultValue={subadmin ? 'subadmin' : superadmin ? 'superadmin' : 'admin'} required /></label>}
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
          {subadmin || superadmin
            ? <>
              <Link href="/admin" className="inline-flex items-center gap-2 hover:underline"><ArrowLeft size={16} />Admin sign in</Link>
              <Link href={subadmin ? '/superadmin' : '/subadmin'} className="hover:underline">
                {subadmin ? 'Super Admin sign-in' : 'Sub Admin sign-in'}
              </Link>
            </>
            : <>
              <Link href="/superadmin" className="hover:underline">Super Admin sign-in</Link>
              <Link href="/subadmin" className="hover:underline">Sub Admin sign-in</Link>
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
