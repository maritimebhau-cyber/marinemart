'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import {
  getMarketplaceRole,
  setMarketplaceRole,
  type MarketplaceRole,
} from '../lib/marketplaceRole';

export default function JoinPage() {
  const router = useRouter();
  const [mobile, setMobile] = useState('');
  const [message, setMessage] = useState('');
  const [currentRole, setCurrentRole] = useState<MarketplaceRole | null>(null);

  useEffect(() => {
    const role = getMarketplaceRole();
    setCurrentRole(role);
    if (role) {
      router.replace(role === 'buyer' ? '/dashboard/buyer' : '/sellerdashboard/gstverifyform');
    }
  }, [router]);

  const registerBuyer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mobile.length !== 10) {
      setMessage('Enter a valid 10-digit mobile number to continue.');
      return;
    }

    setMarketplaceRole('buyer');
    router.push('/dashboard/buyer');
  };

  const openSellerRegistration = () => {
    if (getMarketplaceRole() === 'buyer') {
      setMessage('This account is registered as a buyer. Sign out before creating a seller account.');
      return;
    }
    router.push('/component/seller');
  };

  if (currentRole) return null;

  return (
    <main className="min-h-[calc(100vh-56px)] bg-slate-50 px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">MarineMart</p>
          <h1 className="mt-3 text-3xl font-bold text-slate-900">Choose your account type</h1>
          <p className="mx-auto mt-3 max-w-xl text-slate-600">
            Register separately as a buyer or a seller. Your account opens the matching dashboard.
          </p>
        </div>

        {message && (
          <p role="alert" className="mx-auto mt-6 max-w-2xl rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-900">
            {message}
          </p>
        )}

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 inline-flex rounded-full bg-teal-50 px-3 py-1 text-sm font-semibold text-teal-800">Buyer account</div>
            <h2 className="text-xl font-bold text-slate-900">I want to buy</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Find marine products and services, contact suppliers, and manage your requirements.</p>
            <form onSubmit={registerBuyer} className="mt-5 space-y-3">
              <label htmlFor="buyer-mobile" className="block text-sm font-medium text-slate-700">Mobile number</label>
              <input
                id="buyer-mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={mobile}
                onChange={(event) => setMobile(event.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="Enter 10-digit mobile number"
                className="h-11 w-full rounded-lg border border-slate-300 px-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
              <button type="submit" className="h-11 w-full rounded-lg bg-teal-700 px-4 font-semibold text-white hover:bg-teal-800">
                Continue as buyer
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 inline-flex rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-800">Seller account</div>
            <h2 className="text-xl font-bold text-slate-900">I want to sell</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Create a business profile, add your products or services, and reach marine buyers.</p>
            <button type="button" onClick={openSellerRegistration} className="mt-5 h-11 w-full rounded-lg bg-indigo-900 px-4 font-semibold text-white hover:bg-indigo-800">
              Register as seller
            </button>
            <p className="mt-3 text-xs leading-5 text-slate-500">Seller registration includes business details and product listings.</p>
          </section>
        </div>

        <p className="mt-7 text-center text-sm text-slate-600">
          Already registered? <Link href="/" className="font-semibold text-teal-700 hover:underline">Return to MarineMart</Link>
        </p>
      </div>
    </main>
  );
}
