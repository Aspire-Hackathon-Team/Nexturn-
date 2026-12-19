import { z } from 'zod';

export const loginCredentialsSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

export const registerCustomerSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().optional().default(''),
  password: z.string().min(4, 'Password must be at least 4 characters'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().optional(),
  notificationPrefs: z
    .object({
      inApp: z.boolean().optional(),
      smsFuture: z.boolean().optional(),
      whatsappFuture: z.boolean().optional(),
      pushFuture: z.boolean().optional(),
    })
    .optional(),
});

export type LoginCredentials = z.infer<typeof loginCredentialsSchema>;
export type RegisterCustomerPayload = z.infer<typeof registerCustomerSchema>;
export type UpdateProfilePayload = z.infer<typeof updateProfileSchema>;
