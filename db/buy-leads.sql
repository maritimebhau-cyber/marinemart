BEGIN;

CREATE TABLE IF NOT EXISTS mm_sellers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company text NOT NULL CHECK (char_length(company) BETWEEN 2 AND 100),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  categories text[] NOT NULL CHECK (cardinality(categories) BETWEEN 1 AND 42),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS mm_seller_sessions (
  token_hash text PRIMARY KEY,
  seller_id uuid NOT NULL REFERENCES mm_sellers ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS mm_session_expiry ON mm_seller_sessions (expires_at);

CREATE TABLE IF NOT EXISTS mm_enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id text NOT NULL,
  product text NOT NULL CHECK (char_length(product) BETWEEN 2 AND 160),
  location text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (email <> '' OR phone <> '')
);
CREATE INDEX IF NOT EXISTS mm_enquiry_matching ON mm_enquiries (category_id, created_at DESC, id);

-- Only a trusted payment process may write these records.
CREATE TABLE IF NOT EXISTS mm_requirement_payments (
  payment_id text PRIMARY KEY CHECK (payment_id <> ''),
  buyer_id text NOT NULL,
  enquiry_id uuid NOT NULL REFERENCES mm_enquiries ON DELETE CASCADE,
  status text NOT NULL
);
CREATE INDEX IF NOT EXISTS mm_requirement_paid ON mm_requirement_payments (buyer_id, enquiry_id)
  WHERE status = 'succeeded';

CREATE TABLE IF NOT EXISTS mm_saved_leads (
  seller_id uuid NOT NULL REFERENCES mm_sellers ON DELETE CASCADE,
  enquiry_id uuid NOT NULL REFERENCES mm_enquiries ON DELETE CASCADE,
  PRIMARY KEY (seller_id, enquiry_id)
);

COMMIT;
