import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '../../lib/leadStorage';
import { createBlobEnquiry, usesBuyLeadsBlob } from '../../lib/buyLeadsBlob';
import { categoryId, failed, json, payload, throttle } from '../../lib/sellerSession';

const enquiry = z.object({
  product: z.string().trim().min(2).max(160),
  categoryId,
  location: z.string().trim().max(100).default(''),
  email: z.string().trim().max(254).default(''),
  mobile: z.string().trim().max(64).default(''),
  dialCode: z.string().regex(/^\d{1,4}$/).default('91'),
});

export async function POST(request: NextRequest) {
  try {
    throttle(request, 'enquiry', 15);
    const result = enquiry.safeParse(await payload(request));
    if (!result.success) return json({ error: 'Check the product, category and contact details.' }, 400);
    const { product, categoryId, location, dialCode } = result.data;
    const email = z.email().max(254).safeParse(result.data.email).success ? result.data.email : '';
    const digits = result.data.mobile.replace(/\D/g, '');
    const phoneDigits = digits.length >= 6 && digits.length + dialCode.length <= 15 ? digits : '';
    if (!email && !phoneDigits) return json({ error: 'Enter a valid email or mobile number.' }, 400);
    const phone = phoneDigits ? '+' + dialCode + phoneDigits : '';
    if (usesBuyLeadsBlob()) {
      return json(await createBlobEnquiry({ product, categoryId, location, email, phone }), 201);
    }
    const inserted = await db().query(
      'INSERT INTO mm_enquiries (product, category_id, location, email, phone) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [product, categoryId, location, email, phone],
    );
    return json(inserted.rows[0], 201);
  } catch (error) { return failed(error); }
}
