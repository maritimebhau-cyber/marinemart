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
import { marineCategories, toCategorySlug } from './marineCategories';


// Category Data for Icon Grid - Individual size control for each icon
// sizeClass options: 'small' (120px), 'medium' (160px), 'large' (200px), 'xlarge' (240px)
const iconCategories = [
  { image: '/icon/1_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/2_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/8_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/24.png', sizeClass: 'xlarge' },
  { image: '/icon/9_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/28.png', sizeClass: 'xlarge' },
  { image: '/icon/39.png', sizeClass: 'xlarge' },
  { image: '/icon/27.png', sizeClass: 'xlarge' },
  { image: '/icon/13_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/32.png', sizeClass: 'xlarge' },
  { image: '/icon/12_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/42.png', sizeClass: 'xlarge' },
  { image: '/icon/3_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/7_REE.png', sizeClass: 'xlarge' },
  { image: '/icon/4_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/20_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/19_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/18_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/25.png', sizeClass: 'xlarge' },
  { image: '/icon/26.png', sizeClass: 'xlarge' },
  { image: '/icon/15_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/14_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/41.png', sizeClass: 'xlarge' },
  { image: '/icon/16_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/6_.png', sizeClass: 'xlarge' },
  { image: '/icon/5_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/21_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/22_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/marine-surveying.png', sizeClass: 'xlarge' },
  { image: '/icon/maritime-finance.png', sizeClass: 'xlarge' },
  { image: '/icon/10_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/17_RE.png', sizeClass: 'xlarge' },
  { image: '/icon/11.png', sizeClass: 'xlarge' },
  { image: '/icon/36.png', sizeClass: 'xlarge' },
  { image: '/icon/35.png', sizeClass: 'xlarge' },
  { image: '/icon/33.png', sizeClass: 'xlarge' },
  { image: '/icon/31.png', sizeClass: 'xlarge' },
  { image: '/icon/29.png', sizeClass: 'xlarge' },
  { image: '/icon/30.png', sizeClass: 'xlarge' },
  { image: '/icon/23.png', sizeClass: 'xlarge' },
  { image: '/icon/40.png', sizeClass: 'xlarge' },
  { image: '/icon/37.png', sizeClass: 'xlarge' },
];

// Size mapping object
const sizeMap = {
  small: 'w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 lg:w-36 lg:h-36',    // 96-144px
  medium: 'w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 lg:w-56 lg:h-56',   // 128-224px
  large: 'w-40 h-40 sm:w-48 sm:h-48 md:w-56 md:h-56 lg:w-64 lg:h-64',    // 160-256px
  xlarge: 'w-full max-w-[clamp(136px,100svh-488px,288px)] aspect-square',
};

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

export default function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isUserScrolled, setIsUserScrolled] = useState(false);
  const [isFormFocused, setIsFormFocused] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);

  const features = [
    {
      icon: "verified.png",
      title: "Connect with verified sellers",
      desc: "Tell us your requirement & let our experts find verified sellers for you",
      btn: "Get Verified Sellers",
    },
    {
      icon: "store.png",
      title: "Sell on IndiaMART for free",
      desc: "Reach out to more than 21+ crore buyers. Sell with us.",
      btn: "Start Selling",
    },
    {
      icon: "mobile.png",
      title: "Download our App",
      desc: "Get instant notifications on the go. Download our App Now",
      btn: "Download Now",
    },
    {
      icon: "tally.png",
      title: "Tally on Mobile",
      desc: "With Live Keeping, SMEs can now connect their Tally offline data to mobile app",
      btn: "Know More",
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
  const filteredCategories = normalizedCategoryQuery
    ? marineCategories.filter(
        (cat) =>
          cat.name.toLowerCase().includes(normalizedCategoryQuery) ||
          cat.services.some((s) => s.toLowerCase().includes(normalizedCategoryQuery))
      )
    : marineCategories;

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
                      <RequirementForm />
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
          {iconCategories.map((cat, idx) => (
            <div
              key={idx}
              onClick={() => console.log(`Category clicked: ${idx + 1}`)}
              className={`group flex items-center justify-center cursor-pointer transition-all duration-300 hover:scale-110 hover:drop-shadow-2xl ${sizeMap[cat.sizeClass as keyof typeof sizeMap]}`}
            >
              <div className="w-full h-full relative">
                <Image
                  src={cat.image}
                  alt={`Category ${idx + 1}`}
                  fill
                  sizes="(max-width: 640px) 45vw, (max-width: 768px) 30vw, (max-width: 1024px) 22vw, 256px"
                  className="object-contain"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MARITIME CATEGORY SECTIONS */}
      <div className="bg-slate-50 py-12 md:py-16">
        <div className="max-w-[1600px] mx-auto px-4 md:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-blue-900">
              Maritime Categories &amp; Services
            </h2>
            <input
              type="search"
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-11">
              {filteredCategories.map((category) => (
                <section key={category.name}>
                  <h3 className="text-lg font-bold text-blue-900 mb-3">
                    {category.name}
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
                    <div className="relative min-h-[220px] sm:min-h-[210px] rounded-xl overflow-hidden flex items-end">
                      <Image
                        src={category.image}
                        alt={category.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
                        className="object-cover"
                      />
                      <div className="relative z-10 w-full pt-9 px-3 pb-2.5 pl-7 text-white font-bold bg-gradient-to-t from-black/85 via-black/45 to-transparent">
                        <ul className="list-disc m-0 space-y-1 text-sm md:text-[15px] marker:text-white">
                          {category.services.slice(0, 3).map((service, i) => (
                            <li key={i}>{service}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <ul className="list-disc pl-5 m-0 text-blue-900 marker:text-black space-y-1.5 text-sm md:text-[15px]">
                      {category.services.slice(3).map((service, i) => (
                        <li key={i}>
                          <Link
                            href={`/machine/${toCategorySlug(service)}`}
                            className="hover:underline"
                          >
                            {service}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>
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

          <RequirementForm />
        </div>
      </section>

      {/* FEATURES SECTION */}
      <div className="w-full bg-white mt-8">
        <div className="px-6 py-8">
          <h2 className="text-2xl font-semibold mb-8">
            More for You
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((item, index) => (
              <div 
                key={index} 
                className={`text-center px-4 ${index !== 3 ? 'lg:border-r lg:border-gray-300' : ''}`}
              >
                <div className="w-12 h-12 mx-auto relative mb-4">
                  <Image
                    src={`/icons/${item.icon}`}
                    alt="feature"
                    fill
                    className="object-contain"
                  />
                </div>

                <h3 className="text-lg font-semibold mb-2">
                  {item.title}
                </h3>

                <p className="text-sm text-gray-600 mb-4">
                  {item.desc}
                </p>

                <button className="px-6 py-2 border border-gray-400 rounded-full text-sm hover:bg-gray-50 transition-colors">
                  {item.btn}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
