'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { accountRequest, PasswordField, primaryButton, useFormReady } from '../component/RegistrationFields';
import { afterSignIn, sessionChanged } from '../lib/marketplaceRole';

type Props = {
  step: 'email' | 'phone' | 'password';
  state: string;
  action: 'register' | 'reset';
  contact: string;
  next: string | null;
  sms?: { apiKey: string; projectId?: string; emulator?: string };
};

async function sendSms(number: string, config: NonNullable<Props['sms']>, container: HTMLDivElement) {
  const [{ initializeApp }, { getAuth, connectAuthEmulator, PhoneAuthProvider, RecaptchaVerifier }] =
    await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const { projectId, apiKey, emulator } = config;
  const auth = getAuth(initializeApp({ projectId, apiKey, authDomain: projectId + '.firebaseapp.com' }, 'marketplace-sms'));
  if (emulator && !auth.emulatorConfig) connectAuthEmulator(auth, emulator);
  const verifier = new RecaptchaVerifier(auth, container, { size: 'invisible' });
  try {
    return await new PhoneAuthProvider(auth).verifyPhoneNumber(number, verifier);
  } finally {
    verifier.clear();
  }
}

export default function VerificationForm({ step, state, action, contact, next, sms }: Props) {
  const ready = useFormReady();
  const captcha = useRef<HTMLDivElement>(null);
  const [sessionInfo, setSessionInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(step === 'email' ? 60 : 0);
  const register = action === 'register';

  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  async function requestSms() {
    if (busy || seconds || !sms || !captcha.current) return;
    setBusy(true);
    setError('');
    try {
      setSessionInfo(await sendSms(contact, sms, captcha.current));
      setSeconds(60);
    } catch (err) {
      const code = (err as { code?: string }).code;
      setError(code === 'auth/too-many-requests' || code === 'auth/quota-exceeded'
        ? 'SMS limit reached. Please try again later.'
        : 'Could not send the SMS. Check the mobile number and try again.');
    } finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (step === 'phone' && !sessionInfo) return requestSms();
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
        await accountRequest('verification', step === 'email' ? { action: 'resend', state }
          : { action: 'sms', state, sessionInfo, code: data.get('code') });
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
              We sent a verification link to <strong className="text-gray-900">{contact}</strong>.
              Open it in this browser within 15 minutes to {register ? 'continue to mobile verification' : 'reset your password'}.
            </p>
            <p className="text-sm text-gray-600">Can’t find it? Check your spam folder.</p>
          </>
        )}
        {step === 'phone' && (
          <>
            <h1 className="text-xl font-bold">Verify your mobile number</h1>
            <p className="text-sm leading-6 text-gray-600">
              {sessionInfo ? 'Enter the 6-digit code sent to ' : 'We’ll send a 6-digit code by SMS to '}
              <strong className="whitespace-nowrap text-gray-900">{contact}</strong>.
            </p>
            {sessionInfo ? (
              <div>
                <label className="mb-1.5 block text-sm font-medium" htmlFor="sms-code">One-time password (OTP)</label>
                <input key={sessionInfo} id="sms-code" name="code" type="text" inputMode="numeric" autoComplete="one-time-code"
                  pattern="[0-9]{6}" required maxLength={6} placeholder="000000"
                  className="h-14 w-full rounded-md border border-slate-300 text-center text-2xl font-semibold tracking-[0.4em] placeholder:text-slate-300 focus:outline-indigo-800" />
              </div>
            ) : (
              <p className="text-xs leading-5 text-gray-500">
                By requesting a code, you agree to share this number with Google for verification and abuse prevention.
                Standard SMS rates may apply.
              </p>
            )}
            <div ref={captcha} />
          </>
        )}
        {step === 'password' && (
          <>
            <h1 className="text-xl font-bold">{register ? 'Create your password' : 'Reset your password'}</h1>
            <p className="text-sm text-gray-600">{register ? 'Email and mobile verified. You can sign in with either one.' : 'Choose a new password for your account.'}</p>
            <PasswordField title="New password" />
            <PasswordField title="Confirm password" name="confirm" />
          </>
        )}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" className={primaryButton} disabled={step === 'email' && seconds > 0}>
          {busy ? 'Please wait…' : step === 'email' ? (seconds ? resend : 'Resend email')
            : step === 'phone' ? (sessionInfo ? 'Verify OTP' : 'Send SMS code')
            : register ? 'Create account' : 'Reset password'}
        </button>
        {step === 'phone' && sessionInfo && (
          <button type="button" disabled={seconds > 0} className="w-full text-sm font-semibold text-teal-700 disabled:text-gray-500"
            onClick={requestSms}>{seconds ? resend : 'Resend SMS'}</button>
        )}
      </fieldset>
    </form>
  );
}
