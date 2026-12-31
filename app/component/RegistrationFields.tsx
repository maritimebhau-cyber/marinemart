'use client';

import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Eye, EyeOff, Mail, ShoppingBag, Smartphone, Store } from 'lucide-react';
import { defaultCountries } from 'react-international-phone';
import 'flag-icons/css/flag-icons.min.css';
import { afterSignIn, sessionChanged, type MarketplaceRole } from '../lib/marketplaceRole';

const field = 'h-12 w-full min-w-0 rounded-md border border-gray-300 bg-white px-3 text-base text-gray-900 outline-none placeholder:text-sm placeholder:text-gray-400 focus:border-indigo-800 focus:ring-1 focus:ring-indigo-800';
const label = 'mb-1.5 block text-sm font-medium text-gray-800';
const link = 'text-sm font-semibold text-indigo-800 hover:underline';
export const primaryButton = 'flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-teal-700 px-3 py-2 font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60';

// Never allow a native form post with credentials while Next.js is hydrating.
const subscribe = () => () => {};
export function useFormReady() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export async function accountRequest(endpoint: 'session' | 'verification', body: object) {
  const response = await fetch('/api/marketplace/' + endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).catch(() => null);
  const data = await response?.json().catch(() => null);
  if (!response?.ok || !data) throw new Error(data?.error || 'Could not connect. Please try again.');
  return data;
}

export function PasswordField({ title, name = 'password', login = false, prefix = 'verify' }: {
  title: string; name?: string; login?: boolean; prefix?: string;
}) {
  const id = prefix + '-' + name;
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className={label}>{title}</label>
      <div className="relative">
        <input id={id} type={visible ? 'text' : 'password'} name={name} required minLength={10} maxLength={72}
          autoComplete={login ? 'current-password' : 'new-password'} placeholder={login ? 'Enter your password' : 'At least 10 characters'}
          className={field + ' pr-12'} />
        <button type="button" className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-500 hover:text-indigo-800"
          onClick={() => setVisible(!visible)} aria-label={(visible ? 'Hide ' : 'Show ') + title.toLowerCase()}>
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

function PhoneField({ id }: { id: string }) {
  const [country, setCountry] = useState('in');
  const [mobile, setMobile] = useState('');
  const dial = '+' + defaultCountries.find(item => item[1] === country)?.[2];
  const tenDigits = ['in', 'us', 'ca'].includes(country);
  return (
    <div className="flex h-12 rounded-md border border-gray-300 bg-white focus-within:border-indigo-800 focus-within:ring-1 focus-within:ring-indigo-800">
      <div className="relative flex shrink-0 items-center gap-1.5 rounded-l-md border-r bg-gray-50 px-2.5 text-sm font-semibold">
        <span aria-hidden="true" className={'fi fi-' + country + ' rounded-sm text-lg'} />
        {dial}
        <ChevronDown size={14} />
        <select aria-label="Country code" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={country}
          onChange={event => setCountry(event.target.value)}>
          {defaultCountries.map(([name, code, prefix]) => <option key={code} value={code}>{name} (+{prefix})</option>)}
        </select>
        <input type="hidden" name="dialCode" value={dial} />
      </div>
      <input id={id} type="tel" name="mobile" autoComplete="tel-national" inputMode="tel" required
        value={mobile} onChange={event => {
          const compact = event.target.value.replace(/[\s().-]/g, '');
          setMobile(compact.startsWith(dial) ? compact.slice(dial.length) : compact);
        }}
        pattern={tenDigits ? '[0-9]{10}' : '[0-9]{7,' + (16 - dial.length) + '}'}
        title={tenDigits ? 'Enter a 10-digit mobile number.' : 'Enter a valid mobile number.'}
        className="min-w-0 flex-1 rounded-r-md px-3 text-base outline-none placeholder:text-sm placeholder:text-gray-400"
        placeholder="Enter mobile number" />
    </div>
  );
}

type Mode = 'login' | 'register' | 'reset';

export function MarketplaceSignInForm({ initialRole, initialMode, next, passwordChanged, id = 'signin' }: {
  initialRole: MarketplaceRole; initialMode: Mode; next: string | null; passwordChanged?: boolean; id?: string;
}) {
  const ready = useFormReady();
  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState(initialRole);
  const [mobile, setMobile] = useState(true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const register = mode === 'register';
  const reset = mode === 'reset';

  function switchMode(nextMode: Mode) {
    setMessage('');
    setMode(nextMode);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const phone = String(form.get('dialCode') || '') + String(form.get('mobile') || '');
    const email = String(form.get('email') || '').trim();
    const contact = mobile ? phone : email;
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'login') {
        const result = await accountRequest('session', { action: mode, contact, password: form.get('password') });
        sessionChanged();
        window.location.replace(afterSignIn(next, result.role));
      } else {
        await accountRequest('verification', register
          ? { action: mode, name: form.get('name'), role, email, phone, next }
          : { action: mode, contact });
        window.location.assign('/verify');
      }
    } catch (error) {
      setMessage((error as Error).message);
      setBusy(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} onChange={() => setMessage('')} className="text-left text-gray-900">
      <fieldset disabled={!ready || busy} className="min-w-0">
        {reset ? (
          <div className="mb-5">
            <button type="button" onClick={() => switchMode('login')} className={link + ' mb-4 flex items-center gap-1'}>
              <ArrowLeft size={16} /> Back to sign in
            </button>
            <h3 className="text-xl font-bold">Forgot password?</h3>
            <p className="mt-1 text-sm text-gray-600">Verify your registered mobile number or email to set a new password.</p>
          </div>
        ) : (
          <div className="mb-5 flex border-b border-gray-200">
            {(['login', 'register'] as const).map(value => (
              <button type="button" key={value} aria-pressed={mode === value} onClick={() => switchMode(value)}
                className="-mb-px flex-1 border-b-[3px] border-transparent pb-3 font-semibold text-gray-500 hover:text-indigo-900 aria-pressed:border-indigo-800 aria-pressed:text-indigo-900">
                {value === 'login' ? 'Sign in' : 'Sign up'}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-4">
          {register && (
            <>
              <fieldset>
                <legend className={label}>Account type</legend>
                <div className="flex gap-3">
                  {(['buyer', 'seller'] as const).map(value => (
                    <button key={value} type="button" aria-pressed={role === value} onClick={() => setRole(value)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-md border border-gray-300 py-2.5 text-sm font-semibold capitalize text-gray-600 aria-pressed:border-teal-700 aria-pressed:bg-teal-50 aria-pressed:text-teal-800">
                      {value === 'buyer' ? <ShoppingBag size={17} /> : <Store size={17} />} {value}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor={id + '-name'} className={label}>Full name</label>
                <input id={id + '-name'} name="name" autoComplete="name" required minLength={2} maxLength={80}
                  placeholder="Enter your full name" className={field} />
              </div>
            </>
          )}
          {passwordChanged && mode === 'login' && (
            <p role="status" className="rounded-md bg-teal-50 p-3 text-sm text-teal-900">Password updated. Sign in with your new password.</p>
          )}
          {(mobile || register) && (
            <div>
              <label htmlFor={id + '-mobile'} className={label}>Mobile number</label>
              <PhoneField id={id + '-mobile'} />
            </div>
          )}
          {(!mobile || register) && (
            <div>
              <label htmlFor={id + '-email'} className={label}>Email address</label>
              <input id={id + '-email'} type="email" name="email" required maxLength={254}
                autoComplete={register ? 'email' : 'username'} className={field} placeholder="Enter your email address" />
            </div>
          )}
          {mode === 'login' && <PasswordField login prefix={id} title="Password" />}
          {register ? (
            <p className="text-sm leading-5 text-gray-600">Verify your email and mobile number, then create your password.</p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" onClick={() => { setMobile(!mobile); setMessage(''); }}
                className={link + ' flex items-center gap-1.5'}>
                {mobile ? <Mail size={16} /> : <Smartphone size={16} />} {mobile ? 'Use email instead' : 'Use mobile instead'}
              </button>
              {!reset && <button type="button" className={link} onClick={() => switchMode('reset')}>Forgot password?</button>}
            </div>
          )}
        </div>

        {message && <p className="mt-4 text-sm text-red-700" role="alert">{message}</p>}
        <button type="submit" className={primaryButton + ' mt-5'}>
          {busy ? 'Please wait…' : register ? 'Verify email' : reset ? (mobile ? 'Continue to SMS' : 'Send reset link') : 'Sign in'}
          {!busy && <ArrowRight size={18} />}
        </button>
      </fieldset>
    </form>
  );
}
