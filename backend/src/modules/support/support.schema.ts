import { z } from 'zod';

export const askSupportSchema = z.object({
  orderId: z.string().min(1).optional(),
  question: z.string().trim().min(2).max(1000),
});

export type AskSupportInput = z.infer<typeof askSupportSchema>;
