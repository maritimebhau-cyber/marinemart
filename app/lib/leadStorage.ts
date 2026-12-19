import { Pool } from 'pg';

export class LeadError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

const runtime = globalThis as typeof globalThis & { marineLeadPool?: Pool };

export function db() {
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) throw new LeadError('Enquiry storage is unavailable. Please try again later.', 503);
  if (!runtime.marineLeadPool) {
    runtime.marineLeadPool = new Pool({
      connectionString, max: 4, idleTimeoutMillis: 10000, connectionTimeoutMillis: 8000,
    });
    runtime.marineLeadPool.on('error', error => console.error('Idle PostgreSQL connection error', error.name));
  }
  return runtime.marineLeadPool;
}
