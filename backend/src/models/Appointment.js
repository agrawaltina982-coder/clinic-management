import mongoose from 'mongoose';
import { ACTIVE_STATUSES, ALL_STATUSES, SLOT_PATTERN } from '../utils/time.js';

const { Schema, model, Types } = mongoose;

const appointmentSchema = new Schema(
  {
    patientId: { type: Types.ObjectId, ref: 'Patient', required: true },
    doctorId: { type: Types.ObjectId, ref: 'Doctor', required: true },
    appointmentDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'],
    },
    appointmentTime: {
      type: String,
      required: true,
      match: [SLOT_PATTERN, 'Time must look like "11:30 AM"'],
    },
    reason: { type: String, required: true, trim: true, maxlength: 200, default: 'General Consultation' },
    status: { type: String, enum: ALL_STATUSES, default: 'pending' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

// Database-level guard: only one pending/approved booking per doctor per slot.
// Rejected, cancelled, and completed bookings release the slot.
appointmentSchema.index(
  { doctorId: 1, appointmentDate: 1, appointmentTime: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ACTIVE_STATUSES } },
    name: 'uniq_active_doctor_slot',
  }
);
appointmentSchema.index({ patientId: 1, appointmentDate: -1 });
appointmentSchema.index({ status: 1, createdAt: -1 });

export const Appointment = model('Appointment', appointmentSchema);
