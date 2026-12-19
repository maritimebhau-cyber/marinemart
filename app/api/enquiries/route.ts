import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '../../lib/leadStorage';
import { categoryId, failed, json, payload, throttle } from '../../lib/sellerSession';

const enquiry = z.object({
  product: z.string().trim().min(2).max(160),
  categoryId,
  location: z.string().trim().max(100).default(''),
  email: z.union([z.literal(''), z.email().max(254)]).default(''),
  mobile: z.string().trim().max(32).regex(/^[0-9 -]*$/).default(''),
  dialCode: z.string().regex(/^\d{1,4}$/).default('91'),
});

export async function POST(request: NextRequest) {
  try {
    throttle(request, 'enquiry', 15);
    const result = enquiry.safeParse(await payload(request));
    if (!result.success) return json({ error: 'Check the product, category and contact details.' }, 400);
    const { product, categoryId, location, email, mobile, dialCode } = result.data;
    const digits = mobile.replace(/[ -]/g, '');
    if (!email && !digits) return json({ error: 'Enter an email or mobile number.' }, 400);
    if (mobile && (digits.length < 6 || digits.length + dialCode.length > 15)) {
      return json({ error: 'Check your mobile number and calling code.' }, 400);
    }
    const phone = digits ? '+' + dialCode + digits : '';
    const inserted = await db().query(
      'INSERT INTO mm_enquiries (product, category_id, location, email, phone) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [product, categoryId, location, email, phone],
    );
    return json(inserted.rows[0], 201);
  } catch (error) { return failed(error); }
}
