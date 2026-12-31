'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { accountRequest, PasswordField, primaryButton, useFormReady } from '../component/RegistrationFields';
import { afterSignIn, sessionChanged } from '../lib/marketplaceRole';

type Props = {
  step: 'email' | 'password';
  state: string;
  action: 'register' | 'reset';
  email: string;
  next: string | null;
};

export default function VerificationForm({ step, state, action, email, next }: Props) {
  const ready = useFormReady();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(step === 'email' ? 60 : 0);
  const register = action === 'register';

  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setError('');
    setBusy(true);
    try {
      if (step === 'password') {
        const password = data.get('password');
        if (password !== data.get('confirm')) throw new Error('Passwords do not match.');
        const result = await accountRequest('session', { action, state, password });
        sessionChanged();
        window.location.replace(register ? afterSignIn(next, result.role) : '/?signin=login&updated=1');
      } else {
        await accountRequest('verification', { action: 'resend', state });
        window.location.replace('/verify');
      }
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const resend = seconds ? 'Resend in ' + seconds + 's' : 'Resend';
  return (
    <form method="post" onSubmit={submit}>
      <fieldset disabled={!ready || busy} className="min-w-0 space-y-4">
        {step === 'email' && (
          <>
            <h1 className="text-xl font-bold">Check your email</h1>
            <p className="break-words text-sm leading-6 text-gray-600">
              We sent a verification link to <strong className="text-gray-900">{email}</strong>.
              Open it in this browser within 15 minutes to {register ? 'create your password' : 'reset your password'}.
            </p>
            <p className="text-sm text-gray-600">Can’t find it? Check your spam folder.</p>
          </>
        )}
        {step === 'password' && (
          <>
            <h1 className="text-xl font-bold">{register ? 'Create your password' : 'Reset your password'}</h1>
            <p className="text-sm text-gray-600">{register ? 'Email verified. Create a password to sign in with your email address.' : 'Choose a new password for your account.'}</p>
            <PasswordField title="New password" />
            <PasswordField title="Confirm password" name="confirm" />
          </>
        )}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" className={primaryButton} disabled={step === 'email' && seconds > 0}>
          {busy ? 'Please wait…' : step === 'email' ? (seconds ? resend : 'Resend email')
            : register ? 'Create account' : 'Reset password'}
        </button>
      </fieldset>
    </form>
  );
}
