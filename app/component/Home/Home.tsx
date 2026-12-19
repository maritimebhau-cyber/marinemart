'use client';

import { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft, ChevronRight, Circle, CircleDot, Handshake, MessagesSquare,
  Send, ShieldCheck, ShoppingCart, UsersRound,
} from 'lucide-react';
import RequirementForm from './RequirementForm';
import styles from './Home.module.css';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CategoryCard from './CategoryCard';
import type { MaritimeContent } from './marineCategories';


// Use the original IDs so admin edits and sorting cannot change which icon opens a category.
const categoryIcons: Record<string, { image: string; sizeClass: keyof typeof sizeMap }> = {
  'shipbuilding-ship-yard': { image: '/icon/1_RE.png', sizeClass: 'xlarge' },
  'dry-docking': { image: '/icon/2_RE.png', sizeClass: 'xlarge' },
  'marine-engineering-repair': { image: '/icon/8_RE.png', sizeClass: 'xlarge' },
  'underwater-services': { image: '/icon/24.png', sizeClass: 'xlarge' },
  'marine-supply': { image: '/icon/9_RE.png', sizeClass: 'xlarge' },
  'maritime-equipment': { image: '/icon/28.png', sizeClass: 'xlarge' },
  'navigation-marine-electronics': { image: '/icon/39.png', sizeClass: 'xlarge' },
  'maritime-digital-solutions': { image: '/icon/27.png', sizeClass: 'xlarge' },
  'maritime-consultancy': { image: '/icon/13_RE.png', sizeClass: 'xlarge' },
  'material-supply-by-impa-code': { image: '/icon/32.png', sizeClass: 'xlarge' },
  'marine-environmental-services': { image: '/icon/12_RE.png', sizeClass: 'xlarge' },
  'marine-medical-services': { image: '/icon/42.png', sizeClass: 'xlarge' },
  'ship-sale-purchase': { image: '/icon/3_RE.png', sizeClass: 'xlarge' },
  'ship-management-operations': { image: '/icon/7_REE.png', sizeClass: 'xlarge' },
  'ship-agency-services': { image: '/icon/4_RE.png', sizeClass: 'xlarge' },
  'cargo-broking': { image: '/icon/20_RE.png', sizeClass: 'xlarge' },
  'ship-broking': { image: '/icon/19_RE.png', sizeClass: 'xlarge' },
  'ship-chartering': { image: '/icon/18_RE.png', sizeClass: 'xlarge' },
  'classification-society-services': { image: '/icon/25.png', sizeClass: 'xlarge' },
  'crewing-manpower': { image: '/icon/26.png', sizeClass: 'xlarge' },
  'maritime-legal-services': { image: '/icon/15_RE.png', sizeClass: 'xlarge' },
  'marine-insurance': { image: '/icon/14_RE.png', sizeClass: 'xlarge' },
  'flag-state-registry': { image: '/icon/41.png', sizeClass: 'xlarge' },
  'maritime-security': { image: '/icon/16_RE.png', sizeClass: 'xlarge' },
  'port-terminal-services': { image: '/icon/6_.png', sizeClass: 'xlarge' },
  'stevedoring-cargo-handling': { image: '/icon/5_RE.png', sizeClass: 'xlarge' },
  'maritime-logistics-supply-chain': { image: '/icon/21_RE.png', sizeClass: 'xlarge' },
  'warehousing-storage': { image: '/icon/22_RE.png', sizeClass: 'xlarge' },
  'marine-surveying-inspection': { image: '/icon/marine-surveying.png', sizeClass: 'xlarge' },
  'maritime-finance': { image: '/icon/maritime-finance.png', sizeClass: 'xlarge' },
  'offshore-oil-gas': { image: '/icon/10_RE.png', sizeClass: 'xlarge' },
  'marine-emergency-services': { image: '/icon/17_RE.png', sizeClass: 'xlarge' },
  'marine-safety-compliance': { image: '/icon/11.png', sizeClass: 'xlarge' },
  'maritime-infrastructure-construction': { image: '/icon/36.png', sizeClass: 'xlarge' },
  'dredging-coastal-engineering': { image: '/icon/35.png', sizeClass: 'xlarge' },
  'cruise-yacht-tourism-fisheries': { image: '/icon/33.png', sizeClass: 'xlarge' },
  'exhibitions-conferences': { image: '/icon/31.png', sizeClass: 'xlarge' },
  'maritime-media': { image: '/icon/29.png', sizeClass: 'xlarge' },
  'maritime-publications': { image: '/icon/30.png', sizeClass: 'xlarge' },
  'maritime-training': { image: '/icon/23.png', sizeClass: 'xlarge' },
  'maritime-research-academia': { image: '/icon/40.png', sizeClass: 'xlarge' },
  'hydrographic-oceanographic-services': { image: '/icon/37.png', sizeClass: 'xlarge' },
};

// Size mapping object
const sizeMap = {
  small: 'w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 lg:w-36 lg:h-36',    // 96-144px
  medium: 'w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 lg:w-56 lg:h-56',   // 128-224px
  large: 'w-40 h-40 sm:w-48 sm:h-48 md:w-56 md:h-56 lg:w-64 lg:h-64',    // 160-256px
  xlarge: 'w-full max-w-[clamp(136px,100svh-488px,288px)] aspect-square',
};

function CategoryIcon({ name, src }: { name: string; src?: string }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      {!loaded && (
        <span
          aria-hidden={Boolean(src)}
          className="absolute inset-2 grid place-items-center rounded-xl bg-slate-50 px-2 text-center text-sm font-semibold leading-snug text-blue-900 [overflow-wrap:anywhere]"
        >
          {name}
        </span>
      )}
      {src && (
        <Image
          src={src}
          alt={name}
          fill
          sizes="(max-width: 640px) 45vw, (max-width: 768px) 30vw, (max-width: 1024px) 22vw, 256px"
          className={loaded ? 'object-contain' : 'opacity-0'}
          onLoad={(event) => setLoaded(event.currentTarget.naturalWidth > 0)}
          onError={() => setLoaded(false)}
        />
      )}
    </>
  );
}

const carouselItems = [
  {
    type: 'video',
    url: '/images/boatimage.mp4',
    title: 'FIND VERIFIED MARINE SUPPLIERS AND SERVICES WORLDWIDE',
    subtitle: "MarineMart is the world's largest online marketplace, connecting buyers with suppliers.",
  },
  {
    type: 'image',
    url: '/images/connectivity.png',
    alt: 'Industrial equipment',
    title: 'MARINE SUPPLIERS WORLDWIDE, ONE SEARCH AWAY',
    subtitle: 'Every Port. Every Service. One Marketplace.',
  },
  { type: 'requirement' },
] as const;

const buyerBenefits = [
  { icon: ShoppingCart, label: 'Convenience of Purchase' },
  { icon: MessagesSquare, label: 'Competitive quotes' },
  { icon: ShieldCheck, label: 'Direct Supplier Contact' },
  { icon: UsersRound, label: '1 Million+ Users' },
];

const quoteSteps = [
  { icon: Send, description: 'Tell us what', emphasis: 'You Need' },
  { icon: MessagesSquare, description: 'Receive free quotes', emphasis: 'from sellers' },
  { icon: Handshake, description: 'Seal the', emphasis: 'Deal' },
];

export default function Home({ content }: { content: MaritimeContent }) {
  const router = useRouter();
  const marineCategories = content.categories;
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isUserScrolled, setIsUserScrolled] = useState(false);
  const [isFormFocused, setIsFormFocused] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('maritime-categories');
    channel.onmessage = () => router.refresh();
    return () => channel.close();
  }, [router]);

  const features = [
    {
      icon: <path d="M18 4 30 8.5V18c0 7-5 12.5-12 14C11 30.5 6 25 6 18V8.5L18 4ZM12.5 18l4 4 7-8" />,
      title: 'Connect with Verified Suppliers',
      desc: "Tell us what you need and we'll match you with suitable marine suppliers.",
      label: 'Get Quotes',
      href: '#get-quotes',
    },
    {
      icon: <path d="M4 13 7 6h22l3 7H4Zm2 0v17h24V13M13.5 30v-9h9v9" />,
      title: 'Sell on MarineMart for Free',
      desc: 'List your products and services and reach buyers worldwide.',
      label: 'Start Selling',
      href: '/component/seller',
    },
    {
      icon: (
        <>
          <rect x="4" y="4" width="11" height="11" rx="1.5" />
          <rect x="21" y="4" width="11" height="11" rx="1.5" />
          <rect x="4" y="21" width="11" height="11" rx="1.5" />
          <rect x="21" y="21" width="11" height="11" rx="1.5" />
        </>
      ),
      title: 'Browse by Category',
      desc: `Explore ${marineCategories.length} marine service categories.`,
      label: 'View All',
      href: '#browse-categories',
    },
    {
      icon: (
        <>
          <circle cx="18" cy="18" r="14" />
          <path d="M14.5 14a3.6 3.6 0 1 1 6 2.7C19 18 18 18.5 18 21m0 5h.01" />
        </>
      ),
      title: 'Need Help?',
      desc: 'Our team is here to help you find the right supplier.',
      label: 'Contact Us',
      href: '/dashboard/mytickets',
    },
  ];

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 100) {
        setIsUserScrolled(true);
      } else if (window.scrollY < 50 && isUserScrolled) {
        setIsUserScrolled(false);
        if (!isFormFocused) setCurrentSlide(0);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isUserScrolled, isFormFocused]);

  useEffect(() => {
    if (isUserScrolled || isFormFocused) return;
    const timer = window.setTimeout(() => {
      setCurrentSlide((currentSlide + 1) % carouselItems.length);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [currentSlide, isUserScrolled, isFormFocused]);

  // Handle video play when slide becomes active
  useEffect(() => {
    if (videoRef.current && currentSlide === 0) {
      videoRef.current.currentTime = 0;
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          if (videoRef.current) {
            videoRef.current.muted = true;
            videoRef.current.play();
          }
        });
      }
    } else if (videoRef.current && currentSlide !== 0) {
      videoRef.current.pause();
    }
  }, [currentSlide]);

  const normalizedCategoryQuery = categorySearch.trim().toLowerCase();
  const filteredCategories = marineCategories.filter((category) => {
    if (selectedCategoryId) return category.id === selectedCategoryId;
    return !normalizedCategoryQuery ||
      category.name.toLowerCase().includes(normalizedCategoryQuery) ||
      category.services.some((service) => service.toLowerCase().includes(normalizedCategoryQuery));
  });

  return (
    <div className="w-full min-h-screen bg-gray-100 [--columns:2] sm:[--columns:3] md:[--columns:4] lg:[--columns:6]">
      {/* HERO CAROUSEL */}
      <div className={`${styles.carousel} relative w-full overflow-hidden bg-black`}>
        <div
          className="flex h-full transition-transform ease-in-out duration-[2000ms] motion-reduce:transition-none"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {carouselItems.map((item, index) => (
            <div key={item.type} inert={index !== currentSlide} className="relative h-full min-w-full">
              {item.type === 'requirement' ? (
                <div className="flex h-full items-center bg-[#eef0f1] px-3 pb-14 pt-2 sm:px-20 md:px-24">
                  <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-8 lg:grid-cols-2 xl:gap-16">
                    <ul className="hidden grid-cols-2 lg:grid">
                      {buyerBenefits.map(({ icon: Icon, label }) => (
                        <li
                          key={label}
                          className="flex flex-col items-center gap-4 border-gray-300 px-3 py-[min(5cqh,2rem)] text-center text-lg font-bold uppercase leading-tight text-gray-900 odd:border-r [&:nth-child(-n+2)]:border-b xl:text-xl"
                        >
                          <Icon aria-hidden="true" className="size-14 text-indigo-900" strokeWidth={1.75} />
                          <span className="max-w-44 text-balance">{label}</span>
                        </li>
                      ))}
                    </ul>
                    <div
                      className={styles.slideForm}
                      onFocus={() => setIsFormFocused(true)}
                      onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) setIsFormFocused(false);
                      }}
                    >
                      <RequirementForm categories={marineCategories} />
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {item.type === 'video' ? (
                    <video
                      ref={videoRef}
                      src={item.url}
                      className="h-full w-full object-cover"
                      muted
                      loop
                      playsInline
                      preload="auto"
                      autoPlay
                    />
                  ) : (
                    <Image src={item.url} alt={item.alt} fill sizes="100vw" className="object-cover" />
                  )}

                  <div className={`${styles.slideCopy} absolute top-[46%] left-1/2 md:left-[37%] -translate-x-1/2 md:translate-x-0 -translate-y-1/2 text-white w-[90%] sm:w-[calc(100%-9rem)] md:w-[calc(63%-6rem)] max-w-[800px] text-center md:text-left`}>
                    <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-4 drop-shadow-lg" style={{ textShadow: '3px 3px 6px #000' }}>
                      {item.title}
                    </h2>
                    <p className="text-base sm:text-lg md:text-xl lg:text-2xl font-light mb-6 drop-shadow-md" style={{ textShadow: '2px 2px 4px #000' }}>
                      {item.subtitle}
                    </p>
                    <a
                      href="#browse-categories"
                      className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 sm:px-8 sm:py-4 text-lg font-bold rounded-lg transition-all hover:-translate-y-0.5 hover:shadow-xl"
                    >
                      Explore Now
                    </a>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        <button
          aria-label="Previous slide"
          onClick={() => setCurrentSlide((currentSlide - 1 + carouselItems.length) % carouselItems.length)}
          className="absolute bottom-4 left-4 sm:bottom-auto sm:top-1/2 md:left-8 sm:-translate-y-1/2 bg-white/90 hover:bg-white w-10 h-10 md:w-14 md:h-14 rounded-full flex items-center justify-center transition-all hover:scale-110 shadow-lg"
        >
          <ChevronLeft className="w-5 h-5 md:w-7 md:h-7 text-gray-800" />
        </button>
        <button
          aria-label="Next slide"
          onClick={() => setCurrentSlide((currentSlide + 1) % carouselItems.length)}
          className="absolute bottom-4 right-4 sm:bottom-auto sm:top-1/2 md:right-8 sm:-translate-y-1/2 bg-white/90 hover:bg-white w-10 h-10 md:w-14 md:h-14 rounded-full flex items-center justify-center transition-all hover:scale-110 shadow-lg"
        >
          <ChevronRight className="w-5 h-5 md:w-7 md:h-7 text-gray-800" />
        </button>

        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/40 px-4 py-2 rounded-full backdrop-blur-sm">
          {carouselItems.map((_, idx) => (
            <button
              key={idx}
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={idx === currentSlide ? 'true' : undefined}
              onClick={() => setCurrentSlide(idx)}
              className="flex items-center justify-center w-4 h-4"
            >
              {idx === currentSlide ? (
                <CircleDot className="w-3.5 h-3.5 text-blue-600 fill-current" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-white/70 hover:text-white hover:scale-110 transition-all" />
              )}
            </button>
          ))}
          <span className="whitespace-nowrap text-white text-sm ml-2 pl-2 border-l border-white/30 font-medium">
            {currentSlide + 1} / {carouselItems.length}
          </span>
        </div>

        <div className="absolute bottom-0 left-0 w-full h-1 bg-white/20">
          <div 
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${((currentSlide + 1) / carouselItems.length) * 100}%` }}
          />
        </div>
      </div>

      {/* CATEGORY ICON GRID - INDIVIDUAL SIZE CONTROL */}
      <div id="browse-categories" className="scroll-mt-14 px-4 sm:px-6 lg:px-12 pb-16 bg-white">
        <h2 className={`${styles.categoryHeading} text-3xl md:text-4xl font-bold text-center text-blue-600`}>
          Browse Categories
        </h2>
        
        {/* Grid layout: 6 icons per row on desktop */}
        <div className="grid grid-cols-[repeat(var(--columns),minmax(0,1fr))] gap-4 md:gap-6 max-w-[1600px] mx-auto justify-items-center items-center">
          {marineCategories.map((category) => {
            const icon = categoryIcons[category.id];
            return (
              <a
                key={category.id}
                href="#maritime-categories"
                onClick={() => {
                  setCategorySearch('');
                  setSelectedCategoryId(category.id);
                }}
                className={`relative block rounded-xl transition-all duration-300 hover:scale-110 hover:drop-shadow-2xl focus-visible:outline focus-visible:outline-blue-600 ${sizeMap[icon?.sizeClass ?? 'xlarge']}`}
              >
                <CategoryIcon name={category.name} src={icon?.image} />
              </a>
            );
          })}
        </div>
      </div>

      {/* MARITIME CATEGORY SECTIONS */}
      <div id="maritime-categories" className="scroll-mt-14 bg-slate-50 py-12 md:py-16">
        <div className={`mx-auto px-4 md:px-8 ${selectedCategoryId ? 'max-w-6xl' : 'max-w-[1600px]'}`}>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
            <h2 className="min-w-0 break-words text-2xl md:text-3xl font-bold text-blue-900">
              {content.heading}
            </h2>
            {selectedCategoryId && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-900"
              >
                Show all categories
              </button>
            )}
            <input
              type="search"
              value={categorySearch}
              onChange={(e) => {
                setSelectedCategoryId(null);
                setCategorySearch(e.target.value);
              }}
              placeholder="Search category or service"
              aria-label="Search categories"
              className="w-full sm:w-80 md:w-96 px-4 py-2.5 border border-gray-300 rounded-lg bg-white text-sm text-gray-800 focus:border-blue-600 focus:outline-none shadow-sm"
            />
          </div>

          {filteredCategories.length === 0 ? (
            <p className="text-center text-gray-500 py-12">
              No matching maritime categories or services found.
            </p>
          ) : (
            <div className={`grid grid-cols-1 gap-x-10 gap-y-11 ${selectedCategoryId ? '' : 'lg:grid-cols-2'}`}>
              {filteredCategories.map((category) => (
                <CategoryCard key={category.id} category={category} />
              ))}
            </div>
          )}
        </div>
      </div>

      <section className="bg-[#eef0f1] px-3 py-10 sm:px-8 lg:py-14">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 lg:grid-cols-2 xl:gap-16">
          <div className="text-center text-gray-900">
            <h2 className="mb-8 text-[clamp(24px,8vw,30px)] font-medium leading-tight md:text-4xl">
              Get <strong>free</strong> quotes from <br /> multiple sellers
            </h2>

            <ol className="mx-auto grid max-w-xl grid-cols-3 gap-2 sm:gap-4">
              {quoteSteps.map(({ icon: Icon, description, emphasis }) => (
                <li key={emphasis}>
                  <div className="mx-auto mb-3 flex size-16 items-center justify-center rounded-full bg-white text-teal-700 sm:size-20">
                    <Icon aria-hidden="true" className="size-8 sm:size-10" strokeWidth={1.75} />
                  </div>
                  <p className="text-sm">{description}</p>
                  <p className="font-semibold">{emphasis}</p>
                </li>
              ))}
            </ol>
          </div>

          <div id="get-quotes" className="scroll-mt-20">
            <RequirementForm categories={marineCategories} />
          </div>
        </div>
      </section>

      <section aria-labelledby="more-for-you" className="bg-white text-[#191919]">
        <div className="mx-auto max-w-[1600px] px-4 pt-[30px] pb-8 sm:px-6 sm:pb-16 lg:px-[3.125%]">
          <h2 id="more-for-you" className="text-[28px] font-bold leading-[34px] tracking-[-0.02em] sm:mb-[27px]">
            More for You
          </h2>

          <ul className="grid divide-y divide-gray-200 sm:grid-cols-2 sm:gap-y-8 sm:divide-y-0 lg:grid-cols-4">
            {features.map(({ icon, title, desc, label, href }) => (
              <li
                key={title}
                className="flex flex-col items-center border-gray-200 px-4 py-6 text-center sm:px-6 sm:pt-2 sm:pb-1.5 sm:even:border-l lg:[&:nth-child(3)]:border-l"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 36 36"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="mx-auto mb-[18px] size-9 text-[#37319b]"
                >
                  {icon}
                </svg>
                <h3 className="mx-auto mb-2 max-w-64 text-lg font-bold leading-6 tracking-[-0.01em]">
                  {title}
                </h3>
                <p className="mx-auto mb-[18px] max-w-[232px] text-[13.5px] leading-5 text-[#555d66] sm:min-h-10">
                  {desc}
                </p>
                <Link
                  href={href}
                  className="mb-3 mt-auto inline-flex min-h-11 items-center rounded-full border border-[#736dc6] px-[25px] py-2 text-[13.5px] leading-[19px] text-[#403bad] transition-colors hover:bg-[#37319b] hover:text-white focus-visible:outline focus-visible:outline-offset-4 focus-visible:outline-indigo-700 sm:min-h-0"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
