import { cookies } from 'next/headers';
import Image from 'next/image';
import Boat from '../../../public/images/boat.png';
import Link from 'next/link';
import { ChartLine, CirclePercent, CircleSlash, FileText, Gift, LayoutGrid } from 'lucide-react';
import { marineCategories } from '../Home/marineCategories';
import { MarketplaceSignInForm } from '../RegistrationFields';
import { marketCookie, marketplaceSession } from '../../lib/marketplaceSession';
import SwitchAccount from './SwitchAccount';

const stats = [
  { value: marineCategories.length, label: 'Marine Categories', icon: LayoutGrid },
  { value: 'Free', label: 'Listing', icon: Gift },
  { value: 'Zero', label: 'Commission', icon: CirclePercent },
];

const benefits = [
  { title: 'Grow your Business', description: 'Sell to buyers anytime, anywhere', icon: ChartLine },
  { title: 'Zero Cost', description: 'No commission or transaction fee', icon: CircleSlash },
  { title: 'Manage your Business Better', description: 'Lead management and other features', icon: FileText },
];

const steps = [
  { title: 'Create Account', description: 'Add your name and verify your email and mobile number.' },
  { title: 'Add Business', description: 'Add name, address and email of your company or business.' },
  { title: 'Add Products / Services', description: 'Minimum 3 listings needed. Vessel supplies, repair, crewing, legal and more.' },
];

export default function SellerPage() {
  return (
    <div className="min-h-[calc(100svh-3.5rem)] bg-[#f4f5f6] px-4 py-6 text-[#191919] sm:px-[4.5%] sm:py-8">
      <div className="mx-auto max-w-7xl space-y-8 lg:space-y-10">
        <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_38%] lg:gap-[4%]">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center sm:gap-8 lg:mt-4 lg:items-start lg:justify-start lg:gap-[min(4.5vw,4rem)]">
            <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden sm:size-40 lg:mt-3">
              <Image
                src={Boat}
                alt=""
                className="h-auto w-[205%] max-w-none shrink-0"
                sizes="(min-width: 640px) 328px, 197px"
                priority
              />
            </div>

            <div className="text-center sm:text-left">
              <h1 className="max-w-[390px] text-[clamp(21px,6.5vw,24px)] font-bold leading-tight sm:text-[27px] lg:text-[clamp(24px,2.4vw,28px)]">
                Sell Free on MarineMart, the Global Marine Marketplace
              </h1>
              <dl className="mt-6 flex justify-center gap-6 text-center sm:justify-start sm:gap-[34px]">
                {stats.map(({ value, label, icon: Icon }) => (
                  <div key={label} className="flex flex-col-reverse items-center">
                    <dt className="text-xs leading-[18px] text-gray-600">{label}</dt>
                    <dd className="text-[19px] font-bold leading-6">
                      <Icon aria-hidden="true" className="mx-auto mb-3 size-9 text-blue-600" strokeWidth={1.75} />
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <SellerRegistration />
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr_1.94fr]">
          <div className="rounded-xl bg-white p-5 lg:min-h-[244px]">
            <h2 className="mb-[18px] text-[19px] font-bold leading-[26px]">Sell on MarineMart</h2>
            <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
              {benefits.map(({ title, description, icon: Icon }) => (
                <li key={title} className="flex items-start gap-3">
                  <Icon aria-hidden="true" className="size-[26px] shrink-0 text-blue-600" strokeWidth={1.6} />
                  <div>
                    <h3 className="text-sm text-blue-600">{title}</h3>
                    <p className="text-xs leading-[17px] text-gray-600">{description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="mb-3.5 text-balance text-[19px] font-bold leading-[26px]">Get a free listing in 3 simple steps</h2>
            <ol className="grid gap-3.5 text-center sm:grid-cols-3">
              {steps.map(({ title, description }, index) => (
                <li key={title} className="rounded-lg border border-gray-200 bg-white px-3 py-[19px]">
                  <span className="mx-auto mb-2.5 grid size-9 place-items-center rounded-full bg-indigo-900 font-bold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mb-1 font-semibold leading-[22px] text-indigo-800 lg:text-[clamp(14px,1.4vw,16px)]">{title}</h3>
                  <p className="mx-auto max-w-[180px] text-xs leading-[18px] text-gray-600">{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}

async function SellerRegistration() {
  const member = await marketplaceSession((await cookies()).get(marketCookie)?.value);
  return (
    <div className="mx-auto w-full max-w-md rounded-xl bg-white p-4 sm:p-[22px] lg:max-w-none">
      <h2 className="mb-4 text-[19px] font-bold leading-[26px]">Sell on MarineMart</h2>
      {!member && <MarketplaceSignInForm id="seller" initialRole="seller" initialMode="register" next={null} />}
      {member?.role === 'buyer' && <SwitchAccount />}
      {member?.role === 'seller' && (
        <Link
          href="/sellerdashboard/gstverifyform"
          className="mt-[9px] flex h-[42px] items-center justify-center gap-1 rounded-md bg-teal-700 text-sm font-bold text-white hover:bg-teal-800"
        >
          Start Selling <span aria-hidden="true">→</span>
        </Link>
      )}
      <p className="mt-[9px] text-center text-[11.5px] leading-[17px] text-gray-600">No commission · Free listing</p>
    </div>
  );
}
