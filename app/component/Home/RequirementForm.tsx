'use client';

import { useId, useState, type FormEvent } from 'react';
import { ChevronDown } from 'lucide-react';
import { defaultCountries } from 'react-international-phone';
import { suggestCategory, type LeadCategory } from '../../lib/leadTypes';

const cities = [
  'Ahmedabad', 'Bangalore', 'Chennai', 'Delhi', 'Hyderabad',
  'Indore', 'Kochi', 'Kolkata', 'Mumbai', 'Pune', 'Visakhapatnam',
];

const fieldClass = 'flex h-12 rounded-lg border border-gray-300 bg-white focus-within:border-teal-700 focus-within:ring-1 focus-within:ring-teal-700';
const inputClass = 'min-w-0 flex-1 rounded-lg bg-transparent px-2 text-base text-gray-900 outline-none placeholder:text-xs placeholder:text-neutral-500 sm:px-3 sm:text-[13px]';
const selectClass = 'h-full w-full cursor-pointer appearance-none rounded-l-lg border-r border-gray-300 bg-gray-100 pl-2 pr-5 text-[13px] text-teal-700 outline-none focus-visible:bg-teal-50 sm:pl-3 sm:pr-6 sm:text-sm';
const chevronClass = 'pointer-events-none absolute right-1 top-1/2 size-3.5 -translate-y-1/2 text-teal-700 sm:right-2';

type RequirementProps = {
  categories: LeadCategory[];
  fixedCategory?: LeadCategory;
  service?: string;
};

export default function RequirementForm({ categories, fixedCategory, service = '' }: RequirementProps) {
  const id = useId();
  const [draft, setDraft] = useState<{ service: string; value: string }>();
  const product = draft?.service === service ? draft.value : service.slice(0, 160);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const categoryId = fixedCategory?.id ?? suggestCategory(product, categories);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (!values.email && !values.mobile) {
      setError('Enter an email or mobile number.');
      return;
    }
    const dialCode = defaultCountries.find(country => country[1] === values.dialCode)?.[2];
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, categoryId: values.categoryId || categoryId, dialCode }),
      });
      const result = await response.json();
      if (!response.ok) { setBusy(false); setError(result.error || 'Please try again.'); return; }
      if (fixedCategory) {
        setSubmitted(true);
        setBusy(false);
        setDraft(undefined);
        return;
      }
      try {
        sessionStorage.setItem('mm-submitted', JSON.stringify({id:result.id,category:values.categoryId || categoryId,product,location:values.location}));
      } catch { /* Storage is optional for the confirmation message. */ }
      window.location.assign('/sellerdashboard/buyleads');
    } catch { setBusy(false); setError('Could not submit your enquiry. Please try again.'); }
  }

  if (submitted) return (
    <div role="status" className="rounded-xl bg-white p-6 text-slate-800">
      <h2 className="font-bold text-teal-800">Requirement submitted</h2>
      <p className="my-3 text-sm">Sellers in {fixedCategory?.name} can now see your request.</p>
      <button type="button" className="text-sm font-semibold text-teal-700 hover:underline"
        onClick={() => setSubmitted(false)}>Post another requirement</button>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-[486px] text-left text-[#424951]">
      {!fixedCategory && <h2 className="mb-[18px] text-center text-[28px] font-bold leading-[1.18] text-teal-700 sm:text-[34px]">
        TELL US <br />WHAT YOU NEED
      </h2>}

      <form
        aria-labelledby={`${id}-title`}
        onSubmit={handleSubmit}
        method="post"
        className={`rounded-xl bg-white px-4 py-[22px] text-[13px] leading-[18px] sm:px-[26px] ${fixedCategory ? '[&>div]:h-10' : ''}`}
      >
        <h3 id={`${id}-title`} className="mb-4 text-xl font-bold text-teal-700">
          Get Best Price{fixedCategory && ` for ${fixedCategory.name}`}
        </h3>

        <label htmlFor={`${id}-product`} className={fixedCategory ? 'sr-only' : 'mb-2 block font-semibold'}>
          Enter Product / Service name
        </label>
        <div className={fieldClass}>
          <div className={`relative shrink-0 ${fixedCategory ? 'w-[116px] sm:w-[124px]' : 'w-[116px] sm:w-[140px]'}`}>
            <select name="location" aria-label="Country / City" defaultValue="" className={selectClass}>
              <option value="">Country / City</option>
              <optgroup label="Cities">
                {cities.map(city => <option key={city}>{city}</option>)}
              </optgroup>
              <optgroup label="Countries">
                {defaultCountries.map(([name, code]) => <option key={code}>{name}</option>)}
              </optgroup>
            </select>
            <ChevronDown aria-hidden="true" className={chevronClass} />
          </div>
          <input
            id={`${id}-product`}
            name="product"
            placeholder={fixedCategory ? 'Service needed' : 'Product / Service'}
            value={product}
            onChange={event => setDraft({ service, value: event.target.value })}
            minLength={2}
            maxLength={160}
            required
            pattern=".*\S.*"
            title="Enter a product or service name."
            className={inputClass}
          />
        </div>

        {product.trim() && !categoryId && <select required name="categoryId" aria-label="Marine category" className="mt-2 w-full rounded-lg border p-2" defaultValue="">
          <option value="">Choose a marine category</option>
          {categories.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}
        </select>}
        <label htmlFor={`${id}-email`} className={fixedCategory ? 'sr-only' : 'mb-2 mt-2.5 block font-semibold'}>
          Enter your email
        </label>
        <div className={fixedCategory ? `mt-3 ${fieldClass}` : fieldClass}>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            placeholder={fixedCategory ? 'Enter your email' : 'name@company.com'}
            className={inputClass}
          />
        </div>

        <p className={fixedCategory
          ? 'my-2 flex items-center gap-3 text-xs font-semibold text-slate-500 before:flex-1 before:border-t after:flex-1 after:border-t'
          : 'my-2.5 text-center text-sm font-bold text-gray-600'}>OR</p>

        <label htmlFor={`${id}-mobile`} className={fixedCategory ? 'sr-only' : 'mb-2 block font-semibold'}>
          Enter your mobile
        </label>
        <div className={fieldClass}>
          <div className={`relative shrink-0 ${fixedCategory ? 'w-[96px]' : 'w-[92px] min-[375px]:w-[116px] sm:w-[140px]'}`}>
            <select name="dialCode" aria-label="Calling code" defaultValue="in" className={selectClass}>
              {defaultCountries.map(([name, code, dialCode]) => (
                <option key={code} value={code} title={name}>{code.toUpperCase()} +{dialCode}</option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" className={chevronClass} />
          </div>
          <input
            id={`${id}-mobile`}
            name="mobile"
            type="tel"
            autoComplete="tel-national"
            placeholder={fixedCategory ? 'Mobile number' : 'Enter your mobile number'}
            pattern="(?:\d[ \-]?){6,15}"
            title="Enter 6 to 15 digits, with optional spaces or hyphens."
            className={inputClass}
          />
        </div>

        <p className="mt-2 text-xs text-slate-600">Sellers in this category can see your contact details.</p>
        {error && <p role="alert" className="mt-1 font-medium text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-3 h-12 w-full rounded-lg bg-teal-700 text-base font-bold text-white transition-colors hover:bg-teal-800 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-60"
        >
          {busy ? 'Submitting…' : fixedCategory ? 'Get Best Price' : 'Submit Requirement'}
        </button>
      </form>
    </div>
  );
}
