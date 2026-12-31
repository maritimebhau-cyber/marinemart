import { cookies } from 'next/headers';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import logo from '../../public/images/marinemart.png';
import { verificationCookie } from '../lib/marketplaceSession';
import { firebaseConfig, flowContact, pendingVerification } from '../lib/marketplaceVerification';
import VerificationForm from './VerificationForm';

export const metadata = { title: 'Account verification | MarineMart', robots: { index: false } };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const flow = await pendingVerification((await cookies()).get(verificationCookie)?.value);
  const invalidLink = (await searchParams).error === 'link';
  const registration = flow?.action === 'register';
  const steps = registration ? ['Email', 'Mobile', 'Password'] : ['Verify', 'Password'];
  const active = flow?.step === 'password' ? steps.length - 1 : registration && flow.step === 'phone' ? 1 : 0;
  return (
    <div className="grid min-h-svh place-items-center bg-slate-100 px-3 py-6 text-slate-900">
      <section className="w-full max-w-[440px] overflow-hidden rounded-xl bg-white shadow-lg">
        <Link href="/" className="flex items-center justify-center gap-2 bg-indigo-900 py-4 text-xl font-bold text-white">
          <Image src={logo} alt="" unoptimized className="size-8 rounded-lg bg-white object-contain" /> MarineMart
        </Link>
        <div className="p-5 sm:p-7">
          {flow ? (
            <>
              <ol className="mb-7 flex justify-between gap-2 text-xs font-semibold">
                {steps.map((title, index) => (
                  <li key={title} aria-current={index === active ? 'step' : undefined}
                    className={'flex items-center gap-1.5 ' + (index <= active ? 'text-teal-800' : 'text-slate-500')}>
                    <span className={'grid size-6 place-items-center rounded-full ' +
                      (index <= active ? 'bg-teal-700 text-white' : 'bg-slate-100')}>
                      {index < active ? <Check size={15} /> : index + 1}
                    </span>{title}
                  </li>
                ))}
              </ol>
              {invalidLink && flow.step === 'email' && <p role="alert" className="mb-3 text-sm text-red-700">
                This link is invalid or expired. Open the latest email in this browser or request a new link.
              </p>}
              <VerificationForm key={flow.state} step={flow.step} state={flow.state} action={flow.action}
                contact={flowContact(flow)} next={registration ? flow.next ?? null : null}
                sms={flow.step === 'phone' ? firebaseConfig() : undefined} />
            </>
          ) : (
            <>
              <h1 className="text-xl font-bold">Verification expired</h1>
              <p className="mt-3 text-sm text-slate-600">Start again and open the latest email link in the same browser within 15 minutes.</p>
            </>
          )}
          <Link href={registration ? '/?signin=register&type=' + flow.role : flow ? '/?signin=reset' : '/?signin=login'}
            className="mt-6 flex items-center justify-center gap-1 text-sm font-semibold text-indigo-800 hover:underline">
            <ArrowLeft size={16} /> {flow ? 'Start again' : 'Back to sign in'}
          </Link>
        </div>
      </section>
    </div>
  );
}
