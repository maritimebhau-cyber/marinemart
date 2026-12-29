'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import 'flag-icons/css/flag-icons.min.css';
import { setMarketplaceRole } from '../lib/marketplaceRole';

const countries = [
  { code: 'IN', name: 'India', dialCode: '+91' },
  { code: 'US', name: 'United States Of America', dialCode: '+1' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44' },
  { code: 'AU', name: 'Australia', dialCode: '+61' },
  { code: 'CA', name: 'Canada', dialCode: '+1' },
  { code: 'DE', name: 'Germany', dialCode: '+49' },
  { code: 'FR', name: 'France', dialCode: '+33' },
  { code: 'JP', name: 'Japan', dialCode: '+81' },
  { code: 'CN', name: 'China', dialCode: '+86' },
  { code: 'SG', name: 'Singapore', dialCode: '+65' },
  { code: 'NZ', name: 'New Zealand', dialCode: '+64' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966' },
  { code: 'MY', name: 'Malaysia', dialCode: '+60' },
];

const dialogInput = 'h-12 min-w-0 rounded-xl border border-gray-300 px-3 text-base outline-none placeholder:text-sm placeholder:text-slate-500 focus:border-indigo-900 focus:ring-2 focus:ring-indigo-900/10 max-[350px]:px-2 max-[350px]:placeholder:text-xs';
const dialogLabel = 'mb-2 block text-sm font-medium text-gray-700';

export default function RegistrationFields({ account }: { account: 'buyer' | 'seller' | 'sign-in' }) {
  const dialog = account === 'sign-in';
  const [selectedCountry, setSelectedCountry] = useState(countries[0]);
  const [mobile, setMobile] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [showAll, setShowAll] = useState(dialog);
  const tenDigits = ['IN', 'US', 'CA'].includes(selectedCountry.code);
  const dialDigits = selectedCountry.dialCode.slice(1);
  const maxDigits = tenDigits ? 10 : 15 - dialDigits.length;
  const displayedCountries = showAll ? countries : countries.slice(0, 5);

  function changeMobile(value: string) {
    const compact = value.replace(/[\s().-]/g, '');
    setMobile(compact.startsWith(selectedCountry.dialCode)
      ? compact.slice(selectedCountry.dialCode.length)
      : compact);
  }

  return (
    <>
      {dialog && <label htmlFor="sign-in-mobile" className={dialogLabel}>Mobile number</label>}
      <div
        className="relative"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
        }}
        onKeyDown={(event) => {
          if (isOpen && event.key === 'Escape') {
            event.preventDefault();
            setIsOpen(false);
          }
        }}
      >
        <div className={dialog ? 'flex gap-2 sm:gap-3' : 'flex h-[42px] overflow-hidden rounded-md border border-gray-300 focus-within:border-teal-700'}>
          <button
            type="button"
            aria-expanded={isOpen}
            aria-label={`Country code: ${selectedCountry.name} ${selectedCountry.dialCode}`}
            onClick={() => setIsOpen(!isOpen)}
            className={dialog
              ? 'flex shrink-0 items-center gap-1.5 rounded-xl border border-gray-300 px-2 text-sm font-semibold hover:border-gray-400 sm:gap-2 sm:px-3'
              : 'flex w-24 shrink-0 items-center justify-between border-r border-gray-300 bg-gray-100 pl-3 text-[13px] hover:bg-gray-200'}
          >
            {dialog
              ? <span aria-hidden="true" className={`fi fi-${selectedCountry.code.toLowerCase()} rounded-sm text-lg sm:text-xl`} />
              : selectedCountry.code}{' '}{selectedCountry.dialCode}
            <ChevronDown aria-hidden="true" className="size-4" />
          </button>
          <input
            id={`${account}-mobile`}
            name="mobile"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            aria-label="Mobile number"
            placeholder="Enter mobile number"
            className={dialog ? `${dialogInput} flex-1` : 'min-w-0 flex-1 px-3 text-base outline-none placeholder:text-[13px] placeholder:text-neutral-500 sm:text-[13px]'}
            value={mobile}
            onChange={event => changeMobile(event.target.value)}
            pattern={tenDigits ? '[0-9]{10}' : `[0-9]{7,${maxDigits}}`}
            title={tenDigits ? 'Enter a 10-digit mobile number.' : 'Enter a valid mobile number.'}
          />
        </div>

        {isOpen && (
          <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-md border border-gray-200 bg-white shadow-lg">
            {displayedCountries.map((country) => (
              <button
                key={country.code}
                type="button"
                onClick={() => {
                  setSelectedCountry(country);
                  setIsOpen(false);
                }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-gray-50"
              >
                <span aria-hidden="true" className={`fi fi-${country.code.toLowerCase()} shrink-0 rounded-sm`} />
                <span className="text-gray-700">{country.name}</span>
                <span className="ml-auto text-gray-500">{country.dialCode}</span>
              </button>
            ))}
            {!showAll && countries.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="w-full border-t border-gray-100 px-4 py-2 text-right text-sm text-gray-500 hover:text-gray-700"
              >
                Show More
              </button>
            )}
          </div>
        )}
      </div>

      <p className="py-2 text-center text-[13px] font-bold leading-5 text-gray-600">OR</p>
      {dialog && <label htmlFor="sign-in-email" className={dialogLabel}>Email address</label>}
      <input
        id={`${account}-email`}
        name="email"
        type="email"
        pattern=".+@.+\..+"
        autoComplete="email"
        aria-label="Email address"
        placeholder="Enter your email"
        className={dialog ? `${dialogInput} w-full` : 'h-[42px] w-full rounded-md border border-gray-300 px-3 text-base outline-none placeholder:text-[13px] placeholder:text-neutral-500 focus:border-teal-700 sm:text-[13px]'}
      />
    </>
  );
}

type BuyerFormProps = { onSignIn?: (contact: string) => void };

export function BuyerSignInForm({ onSignIn }: BuyerFormProps) {
  const router = useRouter();
  const dialog = Boolean(onSignIn);
  const [message, setMessage] = useState('');
  const [hasInput, setHasInput] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = event.currentTarget.elements;
    const mobile = fields.namedItem('mobile') as HTMLInputElement;
    const email = fields.namedItem('email') as HTMLInputElement;
    const contact = [mobile, email].find(field => field.value && field.validity.valid);
    if (!contact) {
      if (email.value) {
        setMessage('Enter a valid email address.');
        email.focus();
      } else {
        setMessage(mobile.value ? mobile.title : 'Enter a mobile number or email address to continue.');
        mobile.focus();
      }
      return;
    }

    setMarketplaceRole('buyer');
    onSignIn?.(contact.value);
    router.push('/dashboard/buyer');
  }

  return (
    <form aria-labelledby={dialog ? 'sign-in-title' : 'buyer-registration'} method="post" noValidate
      onSubmit={submit} className={dialog ? 'text-gray-900' : 'mt-5 text-[#191919]'}
      onChange={event => {
        setMessage('');
        const data = new FormData(event.currentTarget);
        setHasInput(Boolean(data.get('mobile') || data.get('email')));
      }}>
      {!dialog && <h3 id="buyer-registration" className="mb-[9px] text-[19px] font-bold leading-[26px]">Free Registration / Sign In</h3>}
      <RegistrationFields account={dialog ? 'sign-in' : 'buyer'} />
      {message && <p role="alert" className="mt-2 text-sm text-red-700">{message}</p>}
      {dialog ? (
        <button type="submit" disabled={!hasInput}
          className="mt-5 h-12 w-full rounded-xl bg-teal-600 font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500">
          Continue
        </button>
      ) : (
        <>
          <button type="submit" className="mt-[9px] flex h-[42px] w-full items-center justify-center gap-1 rounded-md bg-teal-700 text-sm font-bold text-white hover:bg-teal-800">
            Start Buying <span aria-hidden="true">→</span>
          </button>
          <p className="mt-[9px] text-center text-[11.5px] leading-[17px] text-gray-600">Free quotes · Direct supplier contact</p>
        </>
      )}
    </form>
  );
}
