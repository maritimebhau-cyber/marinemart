'use client';

import Image from 'next/image';
import Boat from '../../../public/images/boat.png';
import { useState } from 'react';
import Link from 'next/link';
import { ChartLine, ChevronDown, CirclePercent, CircleSlash, FileText, Gift, LayoutGrid } from 'lucide-react';
import { marineCategories } from '../Home/marineCategories';

// SVG Flag Components for better desktop visibility
const FlagIcon = ({ countryCode }: { countryCode: string }) => {
 const flags: Record<string, React.ReactNode> = {
    IN: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#f93" d="M0 0h640v160H0z" />
        <path fill="#fff" d="M0 160h640v160H0z" />
        <path fill="#128807" d="M0 320h640v160H0z" />
        <g transform="matrix(3.2 0 0 3.2 320 240)">
          <circle r="20" fill="#008" />
          <circle r="17.5" fill="#fff" />
          <circle r="3.5" fill="#008" />
          <g id="d">
            <g id="c">
              <g id="b">
                <g id="a" fill="#008">
                  <circle r=".9" transform="rotate(7.5 -8.8 133.5)" />
                  <path d="M0 17.5L.6 7 0 2l-.6 5z" />
                </g>
                <use href="#a" transform="rotate(15)" />
              </g>
              <use href="#b" transform="rotate(30)" />
            </g>
            <use href="#c" transform="rotate(60)" />
          </g>
          <use href="#d" transform="rotate(120)" />
          <use href="#d" transform="rotate(-120)" />
        </g>
      </svg>
    ),
    US: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#bd3d44" d="M0 0h640v480H0" />
        <path stroke="#fff" strokeWidth="37" d="M0 55.3h640M0 129h640M0 203h640M0 277h640M0 351h640M0 425h640" />
        <path fill="#192f5d" d="M0 0h364.8v258.5H0" />
        <g fill="#fff">
          <path d="M0 0L16.5 1 0 3l19 2-21 2 23 2-24 2 25 2-26 2 27 2-28 2 29 2-30 2 31 2-32 2 33 2-34 2 35 2-36 2 37 2-38 2 39 2-40 2 41 2-42 2 43 2-44 2 45 2-46 2 47 2-48 2 49 2-50 2 51 2-52 2 53 2-54 2 55 2-56 2 57 2-58 2 59 2-60 2 61 2-62 2 63 2-64 2 65 2-66 2 67 2-68 2 69 2-70 2 71 2-72 2 73 2-74 2 75 2-76 2 77 2-78 2 79 2-80 2 81 2-82 2 83 2-84 2 85 2-86 2 87 2-88 2 89 2-90 2 91 2-92 2 93 2-94 2 95 2-96 2 97 2-98 2 99 2-100 2" />
        </g>
      </svg>
    ),
    AE: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#00732f" d="M0 0h640v160H0z" />
        <path fill="#fff" d="M0 160h640v160H0z" />
        <path fill="#000" d="M0 320h640v160H0z" />
        <path fill="red" d="M0 0h220v480H0z" />
      </svg>
    ),
    GB: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#012169" d="M0 0h640v480H0z" />
        <path fill="#FFF" d="M75 0l244 181L562 0h78v62L400 241l240 178v61h-80L320 301 81 480H0v-60l239-178L0 64V0h75z" />
        <path fill="#C8102E" d="M424 281l216 159v40L369 281h55zm-184 20l6 35L54 480H0l240-179zM640 0v3L391 191l2-44L590 0h50zM0 0l239 176h-60L0 42V0z" />
        <path fill="#FFF" d="M241 0v480h160V0H241zM0 160v160h640V160H0z" />
        <path fill="#C8102E" d="M0 193v96h640v-96H0zM273 0v480h96V0h-96z" />
      </svg>
    ),
    AU: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#00008B" d="M0 0h640v480H0z" />
        <g stroke="#fff" strokeWidth="1.6">
          <path fill="#fff" d="M0 0l320 240H0zM0 480l320-240H0zM640 0L320 240h320zM640 480L320 240h320zM320 0v480M0 240h640" />
        </g>
        <g fill="#fff">
          <path d="M0 0l40 24H24l40 24-16 8 24 16-8 8 16 24-8 16 24 40-16 8 16 24-8 8 16 24-16 8 24 16-8 16 24 40-16-8 16-24-8-8 16-24-16-8 24-16-8-16 24-40-16-8 16-24-8-8 16-24-16-8 24-16-8-16-24-40 16 8-16 24 8 8-16 24 16 8-24 16 8 16-24 40 16 8-16 24 8 8-16 24 16 8-24 16 8 16 24 40z" />
        </g>
        <path fill="#fff" d="M0 0h160v120H0z" />
        <path fill="#C8102E" d="M0 0l80 60H0v60h80l-80 60h40l80-60h80v60h-80l80 60h-40l-80-60H0v-60h80L0 60h40l80 60h80V60h-80L120 0H80l-80 60V0z" />
        <path fill="#C8102E" d="M70 0v120h20V0H70zM0 50h160v20H0V50z" />
        <circle fill="#fff" cx="480" cy="120" r="40" />
        <path fill="#C8102E" d="M480 80l12 36h38l-30 22 12 36-30-22-30 22 12-36-30-22h38z" />
      </svg>
    ),
    CA: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#fff" d="M0 0h640v480H0z" />
        <path fill="#f00" d="M0 0h213.3v480H0zM426.7 0H640v480H426.7z" />
        <path fill="#f00" d="M272 69.5l-17.3 65.2 17.3 65.2-17.3-65.2 17.3-65.2zm-17.3 65.2l-65.2 17.3 65.2-17.3 65.2 17.3-65.2-17.3zm0 0l-46.1 46.1 46.1-46.1 46.1 46.1-46.1-46.1zm0 0l-46.1-46.1 46.1 46.1 46.1-46.1-46.1 46.1zM320 40l-12 45.2 12 45.2-12-45.2 12-45.2zm-12 45.2l-45.2 12 45.2-12 45.2 12-45.2-12zm0 0l-32 32 32-32 32 32-32-32zm0 0l-32-32 32 32 32-32-32 32z" />
      </svg>
    ),
    DE: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#ffce00" d="M0 320h640v160H0z" />
        <path d="M0 0h640v160H0z" />
        <path fill="#d00" d="M0 160h640v160H0z" />
      </svg>
    ),
    FR: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#fff" d="M0 0h640v480H0z" />
        <path fill="#002395" d="M0 0h213.3v480H0z" />
        <path fill="#ed2939" d="M426.7 0H640v480H426.7z" />
      </svg>
    ),
    JP: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#fff" d="M0 0h640v480H0z" />
        <circle fill="#bc002d" cx="320" cy="240" r="120" />
      </svg>
    ),
    CN: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#de2910" d="M0 0h640v480H0z" />
        <g fill="#ffde00">
          <path d="M127.8 49l14.2 43.5h46l-37.2 27 14.2 43.5-37.2-27-37.2 27 14.2-43.5-37.2-27h46z" />
          <path d="M260 0l4.4 13.5h14.2l-11.5 8.4 4.4 13.5-11.5-8.4-11.5 8.4 4.4-13.5-11.5-8.4h14.2z" />
          <path d="M298.2 34.8l4.4 13.5h14.2l-11.5 8.4 4.4 13.5-11.5-8.4-11.5 8.4 4.4-13.5-11.5-8.4h14.2z" />
          <path d="M298.2 83.5l4.4 13.5h14.2l-11.5 8.4 4.4 13.5-11.5-8.4-11.5 8.4 4.4-13.5-11.5-8.4h14.2z" />
          <path d="M260 117.8l4.4 13.5h14.2l-11.5 8.4 4.4 13.5-11.5-8.4-11.5 8.4 4.4-13.5-11.5-8.4h14.2z" />
        </g>
      </svg>
    ),
    SG: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#fff" d="M0 0h640v240H0z" />
        <path fill="#ed2939" d="M0 240h640v240H0z" />
        <g fill="#fff">
          <circle cx="160" cy="120" r="36" />
          <g transform="translate(160 120) scale(1.2)">
            <path d="M0-30L6.5-9.3h21.4l-17.3 12.6 6.6 20.3L0 10.9l-17.3 12.6 6.6-20.3-17.3-12.6h21.4z" />
          </g>
        </g>
      </svg>
    ),
    NZ: (
      <svg viewBox="0 0 640 480" className="w-5 h-5 rounded-sm">
        <path fill="#012169" d="M0 0h640v480H0z" />
        <g stroke="#fff" strokeWidth="1.6">
          <path fill="#fff" d="M0 0l320 240H0zM0 480l320-240H0zM640 0L320 240h320zM640 480L320 240h320zM320 0v480M0 240h640" />
        </g>
        <g fill="#fff">
          <path d="M0 0l40 24H24l40 24-16 8 24 16-8 8 16 24-8 16 24 40-16 8 16 24-8 8 16 24-16 8 24 16-8 16 24 40-16-8 16-24-8-8 16-24-16-8 24-16-8-16 24-40-16-8 16-24-8-8 16-24-16-8 24-16-8-16-24-40 16 8-16 24 8 8-16 24 16 8-24 16 8 16-24 40 16 8-16 24 8 8-16 24 16 8-24 16 8 16 24 40z" />
        </g>
        <path fill="#fff" d="M0 0h160v120H0z" />
        <path fill="#C8102E" d="M0 0l80 60H0v60h80l-80 60h40l80-60h80v60h-80l80 60h-40l-80-60H0v-60h80L0 60h40l80 60h80V60h-80L120 0H80l-80 60V0z" />
        <path fill="#C8102E" d="M70 0v120h20V0H70zM0 50h160v20H0V50z" />
        <path fill="#012169" d="M280 120l10 30h32l-26 18 10 30-26-18-26 18 10-30-26-18h32zM480 200l10 30h32l-26 18 10 30-26-18-26 18 10-30-26-18h32zM400 320l10 30h32l-26 18 10 30-26-18-26 18 10-30-26-18h32z" />
      </svg>
    ),
  };

  return flags[countryCode] || <span className="text-lg">🏳️</span>;
};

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
];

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
  { title: 'Create Account', description: 'Add your name and phone number or email to get started.' },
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

function SellerRegistration() {
  const [selectedCountry, setSelectedCountry] = useState(countries[0]);
  const [isOpen, setIsOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const displayedCountries = showAll ? countries : countries.slice(0, 5);

  return (
    <div className="mx-auto w-full max-w-md rounded-xl bg-white p-4 sm:p-[22px] lg:max-w-none">
      <h2 className="mb-[9px] text-[19px] font-bold leading-[26px]">Free Registration / Sign In</h2>

      <div
        className="relative"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setIsOpen(false);
        }}
      >
        <div className="flex h-[42px] overflow-hidden rounded-md border border-gray-300 focus-within:border-teal-700">
          <button
            type="button"
            aria-expanded={isOpen}
            aria-label={`Country code: ${selectedCountry.name} ${selectedCountry.dialCode}`}
            onClick={() => setIsOpen(!isOpen)}
            className="flex w-24 shrink-0 items-center justify-between border-r border-gray-300 bg-gray-100 pl-3 text-[13px] hover:bg-gray-200"
          >
            {selectedCountry.code} {selectedCountry.dialCode}
            <ChevronDown aria-hidden="true" className="size-4" />
          </button>
          <input
            type="tel"
            autoComplete="tel-national"
            aria-label="Mobile number"
            placeholder="Enter mobile number"
            className="min-w-0 flex-1 px-3 text-base outline-none placeholder:text-[13px] placeholder:text-neutral-500 sm:text-[13px]"
            maxLength={10}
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
                <FlagIcon countryCode={country.code} />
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
      <input
        type="email"
        autoComplete="email"
        aria-label="Email address"
        placeholder="Enter your email"
        className="h-[42px] w-full rounded-md border border-gray-300 px-3 text-base outline-none placeholder:text-[13px] placeholder:text-neutral-500 focus:border-teal-700 sm:text-[13px]"
      />
      <Link
        href="/sellerdashboard/gstverifyform"
        className="mt-[9px] flex h-[42px] items-center justify-center gap-1 rounded-md bg-teal-700 text-sm font-bold text-white hover:bg-teal-800"
      >
        Start Selling <span aria-hidden="true">→</span>
      </Link>
      <p className="mt-[9px] text-center text-[11.5px] leading-[17px] text-gray-600">No commission · Free listing</p>
    </div>
  );
}
