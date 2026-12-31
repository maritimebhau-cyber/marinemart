import { LockKeyhole, Mail, Phone, UnlockKeyhole } from 'lucide-react';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { marketCookie } from '../../lib/marketplaceSession';
import { buyerRequirements } from '../../lib/buyerRequirements';
import { marineCategories, toCategorySlug } from '../../component/Home/marineCategories';

const categoryNames = new Map(marineCategories.map(category => [toCategorySlug(category.name), category.name]));

export default async function RequirementsPage({ searchParams }: {
  searchParams: Promise<{ page?: string }>;
}) {
  const requestedPage = Number((await searchParams).page);
  const page = Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 100000 ? requestedPage : 1;
  const cookie = (await cookies()).get(marketCookie)?.value;
  const data = await buyerRequirements(cookie, page).catch(() => null);

  return (
    <div className="mx-auto max-w-4xl py-6 text-slate-800 sm:px-4">
      <h1 className="text-2xl font-bold text-indigo-950">Requirements</h1>
      <p className="mb-6 mt-2 text-sm text-slate-600">
        Browse titles for free. Full details appear after successful payment for that requirement.
      </p>
      {!data ? (
        <p role="alert">Requirements are temporarily unavailable. Please try again later.</p>
      ) : (
        <>
          {!data.items.length && <p>No requirements available.</p>}
          {data.items.map(({ id, product, details }) => (
            <article key={id} className="mb-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="min-w-0 break-words text-lg font-semibold text-indigo-950">{product}</h2>
                {details ? (
                  <span className="flex items-center gap-2 text-sm font-semibold text-teal-700">
                    <UnlockKeyhole size={16} /> Unlocked
                  </span>
                ) : (
                  <span className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-600">
                    <LockKeyhole size={15} /> Payment required
                  </span>
                )}
              </div>
              {details && (
                <div className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-700">
                  <p>{categoryNames.get(details.categoryId) || details.categoryId}</p>
                  <p>{details.location || 'Location unspecified'} · {new Date(details.created).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</p>
                  <div className="mt-3 flex flex-wrap gap-4 font-medium text-teal-800">
                    {details.email && <a className="flex items-center gap-2 break-all hover:underline" href={'mailto:' + details.email}><Mail size={16} />{details.email}</a>}
                    {details.phone && <a className="flex items-center gap-2 hover:underline" href={'tel:' + details.phone}><Phone size={16} />{details.phone}</a>}
                  </div>
                </div>
              )}
            </article>
          ))}
          {(page > 1 || data.hasNext) && (
            <nav aria-label="Requirements" className="flex items-center justify-between gap-3 text-sm text-indigo-900">
              {page > 1 && <Link href={'?page=' + (page - 1)}>Previous</Link>}
              <span>Page {page}</span>
              {data.hasNext && <Link href={'?page=' + (page + 1)}>Next</Link>}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
