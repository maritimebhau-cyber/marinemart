'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  Activity, Check, Eye, Headphones, LayoutGrid, MessageSquare, Phone, PhoneCall,
  ShieldCheck, Star, X,
} from 'lucide-react';
import styles from './Pricing.module.css';

type Plan = {
  name: 'Basic' | 'Growth' | 'Pro' | 'Enterprise';
  price: string;
  subtitle?: string;
  leads?: { monthly: number; unitPrice: string };
  benefits: string[];
  trustSeal?: 'excluded' | 'verified';
};

const plans: Plan[] = [
  {
    name: 'Basic',
    price: 'Free Listing',
    leads: { monthly: 0, unitPrice: '$10' },
    benefits: ['Lower Visibility', 'Up to 10 Product Listings'],
    trustSeal: 'excluded',
  },
  {
    name: 'Growth',
    price: '$129',
    subtitle: 'Per month, billed annually',
    leads: { monthly: 20, unitPrice: '$6.45' },
    benefits: ['Higher Visibility', 'Up to 25 Product Listings'],
    trustSeal: 'excluded',
  },
  {
    name: 'Pro',
    price: '$249',
    subtitle: 'Per month, billed annually',
    leads: { monthly: 30, unitPrice: '$8.30' },
    benefits: ['Premium Visibility', 'Up to 100 Product Listings'],
    trustSeal: 'verified',
  },
  {
    name: 'Enterprise',
    price: 'Custom Pricing',
    subtitle: 'Tailored for your business',
    benefits: ['Priority Visibility', 'Unlimited Product Listings', 'Premium Business Solutions', 'Dedicated Account Support'],
  },
];

const FEATURES = [
  {
    icon: Activity,
    title: 'BuyLeads at Lower Cost',
    description: 'Connect with verified buyers who are looking for the right suppliers for their requirements.',
  },
  {
    icon: Eye,
    title: 'Increased Credibility',
    description: 'The Pro plan includes a verified TrustSEAL badge for your business.',
  },
  {
    icon: MessageSquare,
    title: 'More Business Enquiries',
    description: 'Get direct enquiries from buyers actively looking for your products or services.',
  },
  {
    icon: LayoutGrid,
    title: 'Lead Manager CRM',
    description: 'Organize, track, and manage all your leads in one place. Available on desktop and mobile app.',
  },
  {
    icon: Headphones,
    title: 'Dedicated Account Manager',
    description: 'Enterprise includes dedicated support for your business.',
  },
  {
    icon: PhoneCall,
    title: 'Preferred Number Service',
    description: 'A cloud telephony service that connects up to 5 phone numbers, so no buyer call is missed.',
  },
];

const sellerGuides = [
  {
    title: 'Make your listings easier to find',
    image: '/images/categories/cat-27-0.jpg',
    description: 'Choose a MarineMart category and include the manufacturer, model and part number in each equipment listing.',
  },
  {
    title: 'Respond to service enquiries',
    image: '/images/categories/cat-1-0.jpg',
    description: 'Check the port and service dates before quoting. List labour, travel and materials separately so the buyer can compare costs.',
  },
];

function PricingCard({ plan, selected, onSelect }: {
  plan: Plan;
  selected: boolean;
  onSelect: () => void;
}) {
  const recommended = plan.name === 'Pro';
  return (
    <label className={styles.card} data-plan={plan.name}>
      <input type="radio" className="sr-only" name="seller-plan" value={plan.name}
        checked={selected} onChange={onSelect} aria-label={plan.name}
        aria-describedby={`details-${plan.name}`} />
      <span aria-hidden="true" className={styles.selection}>{selected && <Check size={16} strokeWidth={3} />}</span>
      {recommended && (
        <span className={styles.recommended}>
          <Star size={17} fill="currentColor" strokeWidth={0} aria-hidden="true" /> Recommended
        </span>
      )}
      <span className={styles.badge}>{plan.name}</span>

      <span id={`details-${plan.name}`} className={styles.details}>
        <span className={styles.priceArea}>
          <strong className={plan.price.startsWith('$') ? styles.amount : styles.price}>{plan.price}</strong>
          {plan.subtitle && <span>{plan.subtitle}</span>}
        </span>
        {plan.leads && (
          <span className={styles.leads}>
            <span>BuyLeads<span><strong>{plan.leads.monthly}</strong> in a month</span></span>
            <span>Per BuyLead Price<strong>{plan.leads.unitPrice}</strong></span>
          </span>
        )}
        <span className={styles.benefits}>
          {plan.benefits.map(benefit => (
            <span className={styles.item} key={benefit}>
              <span aria-hidden="true" className={styles.included}><Check size={17} strokeWidth={3} /></span>
              {benefit}
            </span>
          ))}
          {plan.trustSeal === 'excluded' && (
            <span className={styles.item}>
              <span aria-hidden="true" className={styles.excluded}><X size={16} strokeWidth={3} /></span>
              <span><span className="sr-only">Not included, </span>TrustSEAL Badge</span>
            </span>
          )}
          {plan.trustSeal === 'verified' && (
            <span>
              <strong className={styles.item}>
                <ShieldCheck aria-hidden="true" size={26} fill="#1455c7" stroke="white" strokeWidth={2} />
                TrustSEAL Pro Verified Badge
              </strong>
              <span className={styles.caption}>Build buyer confidence with enhanced seller credibility and a premium verified identity.</span>
            </span>
          )}
        </span>
      </span>
    </label>
  );
}

const FeatureCard = ({ icon: Icon, title, description }: typeof FEATURES[0]) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow h-full">
    <div className="flex items-start gap-4">
      <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0">
        <Icon className="w-5 h-5 text-indigo-600" />
      </div>
      <div>
        <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-sm text-gray-500 leading-relaxed">{description}</p>
      </div>
    </div>
  </div>
);

export default function PricingPage() {
  const [selected, setSelected] = useState<Plan['name']>('Pro');
  const subject = encodeURIComponent(`MarineMart callback request for the ${selected} plan`);
  const body = encodeURIComponent(`Please call me about the ${selected} plan.\n\nPhone number (including country code) \nPreferred time and time zone `);

  return (
    <div className={styles.page}>
      <title>Seller Pricing Plans | MarineMart</title>
      <section className={styles.comparison} aria-labelledby="plans-title">
        <h1 id="plans-title">Grow your business faster - Pick your plan today</h1>
        <fieldset className={styles.plans}>
          <legend className="sr-only">Choose your plan</legend>
          {plans.map(plan => (
            <PricingCard key={plan.name} plan={plan} selected={selected === plan.name} onSelect={() => setSelected(plan.name)} />
          ))}
        </fieldset>
        <a href={`mailto:support@marinemart.com?subject=${subject}&body=${body}`}
          className={styles.help} title={`Request a call about ${selected} by email`}>
          <span><Phone aria-hidden="true" size={23} /></span>
          <strong>Need Help?</strong>
          Request a Call Back
        </a>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-12">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Paid plan features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {FEATURES.map((feature, idx) => (
              <FeatureCard key={idx} {...feature} />
            ))}
          </div>
        </div>

        <div className="mt-20">
          <h2 className="mb-8 text-center text-2xl font-bold text-gray-900">Selling on MarineMart</h2>
          <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2">
            {sellerGuides.map(({ title, description, image }) => (
              <article key={title} className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
                <Image src={image} alt="" width={500} height={256} className="h-64 w-full object-cover" />
                <div className="p-6">
                  <h3 className="mb-2 text-xl font-bold text-gray-900">{title}</h3>
                  <p className="text-sm leading-relaxed text-gray-600">{description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
