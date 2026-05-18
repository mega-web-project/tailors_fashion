import { z } from 'zod';

export const loginSchema = z.object({
  identifier: z.string().min(1, 'Email or phone is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean(),
});

export const signUpSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    email: z.string().email('Enter a valid email'),
    phoneNumber: z.string().min(7, 'Phone number is required'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm your password'),
    country: z.string().min(2, 'Country is required'),
    gender: z.string().min(1, 'Gender is required'),
    role: z.enum(['customer', 'vendor']),
    vendorRole: z.enum(['tailor', 'fashion_designer', 'dressmaker', 'seamstress', 'hair_stylist']).optional(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
  .refine((values) => values.role === 'customer' || Boolean(values.vendorRole), {
    path: ['vendorRole'],
    message: 'Select a vendor specialization',
  });

export const otpSchema = z.object({
  otp: z.string().min(4, 'Enter the verification code'),
});

export const customerProfileSchema = z.object({
  fullName: z.string().min(2),
  gender: z.string().min(1),
  dateOfBirth: z.string().min(4),
  country: z.string().min(2),
  city: z.string().min(2),
  language: z.string().min(2),
});

export const vendorProfileSchema = z.object({
  businessName: z.string().min(2),
  bio: z.string().min(10),
  experience: z.string().min(1),
  category: z.string().min(1),
  location: z.string().min(2),
});
