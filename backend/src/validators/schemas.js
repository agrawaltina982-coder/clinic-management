import { z } from 'zod';
import { ALL_STATUSES, DAY_NAMES, SLOT_PATTERN, isValidDate } from '../utils/time.js';

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine(isValidDate, 'Not a real calendar date');

const timeSlot = z.string().regex(SLOT_PATTERN, 'Time must look like "11:30 AM"');
const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');
const gender = z.enum(['male', 'female', 'other', 'prefer_not_to_say']);
const email = z.string().trim().toLowerCase().email('Enter a valid email address');
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters');
const personName = z.string().trim().min(2).max(100);

const availabilitySchema = z
  .array(
    z.object({
      day: z.enum(DAY_NAMES),
      slots: z.array(timeSlot).min(1).max(48),
    })
  )
  .max(7)
  .refine((days) => new Set(days.map((d) => d.day)).size === days.length, 'Each weekday may appear only once');

const paginationQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

export const registerSchema = z.object({
  fullName: personName,
  email,
  password,
  phone: z.string().trim().min(7).max(20),
  address: z.string().trim().max(250).optional().default(''),
  dateOfBirth: dateString.optional(),
  gender: gender.optional(),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

export const doctorCreateSchema = z.object({
  email,
  password,
  fullName: personName,
  department: z.string().trim().min(2).max(80),
  specialization: z.string().trim().min(2).max(120),
  consultationFee: z.number().min(0).max(100000),
  availability: availabilitySchema.optional().default([]),
  isActive: z.boolean().optional().default(true),
});

export const doctorUpdateSchema = doctorCreateSchema.omit({ email: true, password: true }).partial();

export const patientUpdateSchema = registerSchema
  .pick({ fullName: true, phone: true, address: true, dateOfBirth: true, gender: true })
  .partial();

export const appointmentCreateSchema = z.object({
  doctorId: objectId,
  appointmentDate: dateString,
  appointmentTime: timeSlot,
  reason: z.string().trim().min(3).max(200).optional().default('General Consultation'),
});

export const statusSchema = z.object({
  status: z.enum(['approved', 'rejected', 'completed', 'cancelled']),
});

export const consultationSchema = z.object({
  notes: z.string().max(5000).optional().default(''),
  diagnosis: z.string().max(1000).optional().default(''),
  prescriptions: z
    .array(
      z.object({
        medicine: z.string().trim().min(1).max(120),
        dosage: z.string().trim().max(60).optional().default(''),
        frequency: z.string().trim().max(60).optional().default(''),
        duration: z.string().trim().max(60).optional().default(''),
      })
    )
    .max(20)
    .optional()
    .default([]),
  markCompleted: z.boolean().optional().default(false),
});

export const slotsQuery = z.object({ date: dateString });

export const appointmentListQuery = z.object({
  status: z.enum(ALL_STATUSES).optional(),
  date: dateString.optional(),
  ...paginationQuery,
});

export const patientListQuery = z.object({
  search: z.string().trim().max(100).optional(),
  ...paginationQuery,
});

export const doctorListQuery = z.object({
  department: z.string().trim().max(80).optional(),
  search: z.string().trim().max(100).optional(),
  active: z.enum(['true', 'false']).optional(),
});

export { objectId };
