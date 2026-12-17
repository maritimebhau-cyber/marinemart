'use client';

import { useId, type FormEvent } from 'react';
import { ChevronDown } from 'lucide-react';
import { defaultCountries } from 'react-international-phone';

const cities = [
  'Ahmedabad', 'Bangalore', 'Chennai', 'Delhi', 'Hyderabad',
  'Indore', 'Kochi', 'Kolkata', 'Mumbai', 'Pune', 'Visakhapatnam',
];

const fieldClass = 'flex h-12 rounded-lg border border-gray-300 bg-white focus-within:border-teal-700 focus-within:ring-1 focus-within:ring-teal-700';
const inputClass = 'min-w-0 flex-1 rounded-lg bg-transparent px-2 text-base text-gray-900 outline-none placeholder:text-xs placeholder:text-neutral-500 sm:px-3 sm:text-[13px]';
const selectClass = 'h-full w-full cursor-pointer appearance-none rounded-l-lg border-r border-gray-300 bg-gray-100 pl-2 pr-5 text-[13px] text-teal-700 outline-none focus-visible:bg-teal-50 sm:pl-3 sm:pr-6 sm:text-sm';
const chevronClass = 'pointer-events-none absolute right-1 top-1/2 size-3.5 -translate-y-1/2 text-teal-700 sm:right-2';

function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const form = event.currentTarget;
  const email = form.elements.namedItem('email') as HTMLInputElement;
  const mobile = form.elements.namedItem('mobile') as HTMLInputElement;

  if (!email.value && !mobile.value) {
    email.setCustomValidity('Enter your email or mobile number.');
    email.reportValidity();
    email.setCustomValidity('');
    return;
  }

  // The homepage has no quote submission endpoint yet.
  window.alert('Your details are valid. This preview does not send requests to sellers.');
}

export default function RequirementForm() {
  const id = useId();

  return (
    <div className="mx-auto w-full max-w-[486px] text-left text-[#424951]">
      <h2 className="mb-[18px] text-center text-[28px] font-bold leading-[1.18] text-teal-700 sm:text-[34px]">
        TELL US <br />WHAT YOU NEED
      </h2>

      <form
        aria-labelledby={`${id}-title`}
        onSubmit={handleSubmit}
        method="post"
        className="rounded-xl bg-white px-4 py-[22px] text-[13px] leading-[18px] sm:px-[26px]"
      >
        <h3 id={`${id}-title`} className="mb-4 text-xl font-bold text-teal-700">
          Get Best Price
        </h3>

        <label htmlFor={`${id}-product`} className="mb-2 block font-semibold">
          Enter Product / Service name
        </label>
        <div className={fieldClass}>
          <div className="relative w-[116px] shrink-0 sm:w-[140px]">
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
            placeholder="Product / Service"
            required
            pattern=".*\S.*"
            title="Enter a product or service name."
            className={inputClass}
          />
        </div>

        <label htmlFor={`${id}-email`} className="mb-2 mt-2.5 block font-semibold">
          Enter your email
        </label>
        <div className={fieldClass}>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            className={inputClass}
          />
        </div>

        <p className="my-2.5 text-center text-sm font-bold text-gray-600">OR</p>

        <label htmlFor={`${id}-mobile`} className="mb-2 block font-semibold">
          Enter your mobile
        </label>
        <div className={fieldClass}>
          <div className="relative w-[92px] shrink-0 min-[375px]:w-[116px] sm:w-[140px]">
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
            placeholder="Enter your mobile number"
            pattern="(?:\d[ \-]?){6,15}"
            title="Enter 6 to 15 digits, with optional spaces or hyphens."
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          className="mt-4 h-12 w-full rounded-lg bg-teal-700 text-base font-bold text-white transition-colors hover:bg-teal-800 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          Submit Requirement
        </button>
      </form>
    </div>
  );
}
