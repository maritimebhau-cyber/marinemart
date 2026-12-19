import { z } from 'zod';

export const settings = z.strictObject({
  pageSize: z.enum(['10', '20', '50']), compact: z.boolean(),
  sessionMinutes: z.number().int().min(5).max(1440), minPassword: z.number().int().min(8).max(64),
  requireNumbers: z.boolean(), requireSpecial: z.boolean(), requireUppercase: z.boolean(),
  notifyLeads: z.boolean(), notifyBuyers: z.boolean(), notifySellers: z.boolean(), notifyProducts: z.boolean(),
});
