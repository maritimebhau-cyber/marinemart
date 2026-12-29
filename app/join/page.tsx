'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { BuyerSignInForm } from '../component/RegistrationFields';
import { getMarketplaceRole } from '../lib/marketplaceRole';

export default function JoinPage() {
  const router = useRouter();

  useEffect(() => {
    const role = getMarketplaceRole();
    if (role) router.replace(role === 'buyer' ? '/dashboard/buyer' : '/sellerdashboard/gstverifyform');
  }, [router]);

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

        <div className="mt-8 grid items-start gap-5 md:grid-cols-2">
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-4 inline-flex rounded-full bg-teal-50 px-3 py-1 text-sm font-semibold text-teal-800">Buyer account</div>
            <h2 className="text-xl font-bold text-slate-900">I want to buy</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Find marine products and services, contact suppliers, and manage your requirements.</p>
            <BuyerSignInForm />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-4 inline-flex rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-800">Seller account</div>
            <h2 className="text-xl font-bold text-slate-900">I want to sell</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Create a business profile, add your products or services, and reach marine buyers.</p>
            <Link href="/component/seller" className="mt-5 flex h-11 w-full items-center justify-center rounded-lg bg-indigo-900 px-4 font-semibold text-white hover:bg-indigo-800">
              Register as seller
            </Link>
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
