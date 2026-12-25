import { z } from 'zod';

export const updateLocationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  isOnline: z.boolean().optional().default(true),
});

export type UpdateLocationInput = z.infer<typeof updateLocationSchema>;
