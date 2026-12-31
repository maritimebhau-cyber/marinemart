import React from 'react';
import Form from 'next/form';
import Image from 'next/image';
import Link from 'next/link';
import {
  Calculator, FileText, Handshake, MessageCircle, MessageSquare,
  Package, Phone, ShieldCheck, Smartphone, Store, TrendingUp, Zap,
} from 'lucide-react';
import { readBuyerCatalog } from '../../lib/buyerCatalog';
import { readContent } from '../../lib/maritimeContent';
import styles from '../../component/styles/Buyer.module.css';

export const dynamic = 'force-dynamic';

function CatalogThumbnail({ src }: { src: string }) {
  return (
    <div className="relative grid h-[140px] place-items-center overflow-hidden rounded-lg bg-slate-50">
      {src ? (
        <Image src={src} unoptimized={src.startsWith('/api/')} alt="" fill sizes="200px" className="object-cover" />
      ) : <Package className="text-slate-400" size={40} />}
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
export default async function BuyerPage() {
  // A product database outage should not strand a signed-in buyer on an error page.
  const catalog = await readBuyerCatalog().catch(error => {
    console.error('Buyer catalog unavailable', (error as NodeJS.ErrnoException).code);
    return null;
  });
  const categories = catalog?.categories ?? (await readContent()).categories;
  const products = catalog?.products ?? [];
  return (
    <div className={styles.container}>
      {/* ===== SEARCH BAR ===== */}
      <Form action="/component/buyers" className={styles.searchCard}>
        <select name="category" aria-label="Category" className={styles.categorySelect}>
          <option value="">All Categories</option>
          {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <input
          type="search"
          name="q"
          aria-label="Search products and services"
          className={styles.searchInput}
          placeholder="Enter product / service"
        />
        <button className={styles.advanceBtn}>Search Products</button>
      </Form>

      {/* ===== MAIN GRID ===== */}
      <div className={styles.grid}>
        {/* ===== LEFT: CATEGORIES ===== */}
        <div className={styles.categoriesCard}>
          <h2 className="font-semibold">Maritime categories</h2>

          <div className={styles.categoriesRow}>
            {categories.filter(category => category.services.length).map(category => (
              <Link className={styles.categoryBox} key={category.id} prefetch={false}
                href={{ pathname: '/component/buyers', query: { category: category.id } }}>
                <CatalogThumbnail src={category.image} />
                <p>{category.name}</p>
                <span>Browse category</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Buyer access is already checked by the dashboard layout. */}
        <div className={styles.loginCard}>
          <h3>
            <ShieldCheck /> Your buyer account
          </h3>

          <p className={styles.loginSub}>
            Keep your contact details up to date so suppliers can reach you.
          </p>
          <Link className={styles.profileBtn} href="/dashboard/profile">View my profile</Link>

          <hr />

          <h4>Buyer tools</h4>

          <ul>
            <li>
              <Zap className="shrink-0" />
              <span>
                <b>Take Control:</b> Manage Profile Settings, check Posted
                Requirements, and Raise Tickets.
              </span>
            </li>

            <li>
              <Handshake className="shrink-0" />
              <span>
                <b>Optimize Sourcing:</b> View Sellers Matched, compare Quotes,
                and check Seller Trust Scores.
              </span>
            </li>

            <li>
              <MessageSquare className="shrink-0" />
              <span>
                <b>Engage & Review:</b> Chat directly with sellers, Rate &
                Review their services, and Mark Favourites.
              </span>
            </li>
          </ul>
        </div>
      </div>

      {!catalog && (
        <p role="status" className="my-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
          Product listings are temporarily unavailable. You can still browse maritime categories.
        </p>
      )}
      {products.length > 0 && (
        <section className={styles.sectionCard}>
          <h2 className="font-semibold">Products</h2>
          <div className={styles.categoriesRow}>
            {products.slice(0, 8).map(product => (
              <Link className={styles.categoryBox} key={product.id} prefetch={false}
                href={{ pathname: '/component/buyers', query: { category: product.categoryId, q: product.name } }}>
                <CatalogThumbnail src={product.image} />
                <p>{product.name}</p>
                <span>View product</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ===== YOUR ACTIVITY ===== */}
      <section className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>Your Activity</h2>

        <div className={styles.activityGrid}>
          <ActivityCard
            icon={<FileText />}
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
            icon={<MessageCircle />}
            count={0}
            label="Replies"
            variant="lightGreen"
          />
          <ActivityCard
            icon={<Phone />}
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
            icon={<ShieldCheck />}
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
            icon={<Smartphone />}
            title="Download our App"
            desc="Get instant notifications on the go. Download our App Now"
            btn="Download Now"
            variant="orange"
          />

          <MoreCard
            icon={<Calculator />}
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
