'use client';

import React from 'react';
import Image from 'next/image';
import {
  LocationOn,
  KeyboardArrowDown,
  Lock,
  FlashOn,
  Handshake,
  Chat,
  Description,
  TrendingUp,
  ChatBubbleOutline,
  Call,
  VerifiedUser,
  Store,
  PhoneAndroid,
  Calculate,
} from '@mui/icons-material';
import styles from '../../component/styles/Buyer.module.css';

/* ================= INFO CARD ================= */
type InfoCardProps = {
  icon: React.ReactNode;
  title: string;
  desc: string;
  btn: string;
};

function InfoCard({ icon, title, desc, btn }: InfoCardProps) {
  return (
    <div className={styles.infoCard}>
      <div className={styles.iconBox}>{icon}</div>
      <h3>{title}</h3>
      <p>{desc}</p>
      <button>{btn}</button>
    </div>
  );
}

/* ================= ACTIVITY CARD ================= */
type ActivityCardProps = {
  icon: React.ReactNode;
  count: number;
  label: string;
  variant: 'blue' | 'green' | 'lightGreen' | 'orange';
};

function ActivityCard({
  icon,
  count,
  label,
  variant,
}: ActivityCardProps) {
  return (
    <div className={`${styles.activityCard} ${styles[variant]}`}>
      <div className={styles.activityIcon}>{icon}</div>
      <div className={styles.activityCount}>{count}</div>
      <div className={styles.activityLabel}>{label}</div>
    </div>
  );
}

/* ================= MORE CARD ================= */
type CardProps = {
  icon: React.ReactNode;
  title: string;
  desc: string;
  btn: string;
  variant: 'blue' | 'green' | 'orange' | 'purple';
};

function MoreCard({ icon, title, desc, btn, variant }: CardProps) {
  return (
    <div className={`${styles.moreCard} ${styles[variant]}`}>
      <div className={styles.moreIcon}>{icon}</div>
      <h3>{title}</h3>
      <p>{desc}</p>
      <button>{btn}</button>
    </div>
  );
}

/* ================= MAIN PAGE ================= */
export default function BuyerPage() {
  return (
    <div className={styles.container}>
      {/* ===== SEARCH BAR ===== */}
      <div className={styles.searchCard}>
        <div className={styles.locationBox}>
          <LocationOn />
          <span>Indore</span>
          <KeyboardArrowDown />
        </div>

        <input
          className={styles.searchInput}
          placeholder="Enter product / service"
        />

        <button className={styles.advanceBtn}>
          ✨ Advance Search
        </button>
      </div>

      <div className={styles.recent}>Recent Searches:</div>

      {/* ===== MAIN GRID ===== */}
      <div className={styles.grid}>
        {/* ===== LEFT: CATEGORIES ===== */}
        <div className={styles.categoriesCard}>
          <h2>Categories You May Like</h2>

          <div className={styles.categoriesRow}>
            {[
              { title: 'Generic Medicines', img: '/med.jpg' },
              { title: 'Surgical Gloves', img: '/gloves.jpg' },
              { title: 'Basmati Rice', img: '/rice.jpg' },
              { title: 'Flex Printing Machine', img: '/printer.jpg' },
            ].map((item) => (
              <div className={styles.categoryBox} key={item.title}>
                <Image
                  src={item.img}
                  alt={item.title}
                  width={220}
                  height={140}
                />
                <p>{item.title}</p>
                <button>Get Quotes</button>
              </div>
            ))}
          </div>
        </div>

        {/* ===== RIGHT: LOGIN CARD ===== */}
        <div className={styles.loginCard}>
          <h3>
            <Lock /> Complete Your Login
          </h3>

          <p className={styles.loginSub}>
            Secure access to your account via OTP verification.
          </p>

          <button className={styles.otpBtn}>Send OTP</button>

          <p className={styles.switchUser}>
            Sign in as different user
          </p>

          <hr />

          <h4>Unlock Full Access & Features:</h4>

          <ul>
            <li>
              <FlashOn />
              <span>
                <b>Take Control:</b> Manage Profile Settings, check Posted
                Requirements, and Raise Tickets.
              </span>
            </li>

            <li>
              <Handshake />
              <span>
                <b>Optimize Sourcing:</b> View Sellers Matched, compare Quotes,
                and check Seller Trust Scores.
              </span>
            </li>

            <li>
              <Chat />
              <span>
                <b>Engage & Review:</b> Chat directly with sellers, Rate &
                Review their services, and Mark Favourites.
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* ===== SECOND CATEGORIES CAROUSEL ===== */}
      <div className={styles.categoriesCard}>
        <h2>Categories You May Like</h2>

        <div className={styles.carouselWrapper}>
          <div className={styles.categoriesRow} id="category-carousel">
            {[
              {
                title: 'Nutraceuticals',
                img: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843',
              },
              {
                title: 'Bricks',
                img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c',
              },
              {
                title: 'Wood Boards',
                img: 'https://images.unsplash.com/photo-1582582621959-48d27397dc69',
              },
              {
                title: 'Rapid Test Kit',
                img: 'https://images.unsplash.com/photo-1581595219315-a187dd40c322',
              },
            ].map((item) => (
              <div className={styles.categoryBox} key={item.title}>
                <img src={item.img} alt={item.title} />
                <p>{item.title}</p>
                <button>Get Quotes</button>
              </div>
            ))}
          </div>

          {/* RIGHT ARROW */}
          <button
            className={styles.carouselArrow}
            onClick={() => {
              const el = document.getElementById('category-carousel');
              el?.scrollBy({ left: 300, behavior: 'smooth' });
            }}
          >
            ❯
          </button>
        </div>
      </div>

      {/* ===== YOUR ACTIVITY ===== */}
      <section className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>Your Activity</h2>

        <div className={styles.activityGrid}>
          <ActivityCard
            icon={<Description />}
            count={4}
            label="Enquiry Posted"
            variant="blue"
          />
          <ActivityCard
            icon={<TrendingUp />}
            count={0}
            label="BuyLead Posted"
            variant="green"
          />
          <ActivityCard
            icon={<ChatBubbleOutline />}
            count={0}
            label="Replies"
            variant="lightGreen"
          />
          <ActivityCard
            icon={<Call />}
            count={1}
            label="Calls"
            variant="orange"
          />
        </div>
      </section>

      {/* ===== TOP BRANDS (AUTO CAROUSEL) ===== */}
      <section className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>
          Top Brands on MarineMart
        </h2>

        <div className={styles.brandCarousel}>
          <div className={styles.brandTrack}>
            {[
              {
                name: 'Cummins',
                src: 'https://upload.wikimedia.org/wikipedia/commons/6/6a/Cummins_logo.svg',
              },
              {
                name: 'Stanley Black & Decker',
                src: 'https://upload.wikimedia.org/wikipedia/commons/7/73/Stanley_Black_%26_Decker_logo.svg',
              },
              {
                name: 'Hyundai',
                src: 'https://upload.wikimedia.org/wikipedia/commons/4/44/Hyundai_Construction_Equipment_logo.svg',
              },
              {
                name: 'SANY',
                src: 'https://upload.wikimedia.org/wikipedia/commons/3/3b/SANY_logo.svg',
              },

              /* DUPLICATE for seamless loop */
              {
                name: 'Cummins-2',
                src: 'https://upload.wikimedia.org/wikipedia/commons/6/6a/Cummins_logo.svg',
              },
              {
                name: 'Stanley-2',
                src: 'https://upload.wikimedia.org/wikipedia/commons/7/73/Stanley_Black_%26_Decker_logo.svg',
              },
              {
                name: 'Hyundai-2',
                src: 'https://upload.wikimedia.org/wikipedia/commons/4/44/Hyundai_Construction_Equipment_logo.svg',
              },
              {
                name: 'SANY-2',
                src: 'https://upload.wikimedia.org/wikipedia/commons/3/3b/SANY_logo.svg',
              },
            ].map((brand) => (
              <div key={brand.name} className={styles.brandItem}>
                <Image
                  src={brand.src}
                  alt={brand.name}
                  width={160}
                  height={60}
                  className={styles.brandLogo}
                  unoptimized
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== MORE FOR YOU ===== */}
      <section className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>More For You</h2>

        <div className={styles.moreForYouGrid}>
          <MoreCard
            icon={<VerifiedUser />}
            title="Get verified sellers"
            desc="Tell us your requirement & let our experts find verified sellers for you"
            btn="Get verified sellers"
            variant="blue"
          />

          <MoreCard
            icon={<Store />}
            title="Sell on MarineMart for free"
            desc="List your products and services for marine buyers worldwide."
            btn="Start Selling"
            variant="green"
          />

          <MoreCard
            icon={<PhoneAndroid />}
            title="Download our App"
            desc="Get instant notifications on the go. Download our App Now"
            btn="Download Now"
            variant="orange"
          />

          <MoreCard
            icon={<Calculate />}
            title="Tally on Mobile"
            desc="With Live Keeping, SMEs can now connect their Tally offline data to mobile app"
            btn="Know More"
            variant="purple"
          />
        </div>
      </section>
      <section className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>Buying on MarineMart</h2>
        <div className={styles.testimonialGrid}>
          {[
            { title: 'Source equipment', image: 'cat-27-0', tip: 'Include the make, model and part number so suppliers can check compatibility.' },
            { title: 'Plan repairs', image: 'cat-7-0', tip: 'Describe the fault, the vessel type and the dates when the crew can provide access.' },
            { title: 'Order supplies', image: 'cat-8-0', tip: 'List the quantities and delivery port. Include the vessel’s arrival and departure times.' },
            { title: 'Compare quotes', image: 'cat-12-0', tip: 'Check delivery dates, freight costs and what each supplier includes in the price.' },
          ].map(({ title, image, tip }) => (
            <div key={title} className={styles.testimonialCard}>
              <div className={styles.videoBox}>
                <Image src={`/images/categories/${image}.jpg`} alt="" fill sizes="300px" />
              </div>
              <h3 className={styles.buyerName}>{title}</h3>
              <p className={styles.buyerRole}>{tip}</p>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}