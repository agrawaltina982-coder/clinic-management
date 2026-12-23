import mongoose from 'mongoose';
import { DAY_NAMES, SLOT_PATTERN } from '../utils/time.js';

const { Schema, model, Types } = mongoose;

const availabilitySchema = new Schema(
  {
    day: { type: String, enum: DAY_NAMES, required: true },
    slots: {
      type: [String],
      validate: {
        validator: (slots) => slots.every((slot) => SLOT_PATTERN.test(slot)),
        message: 'Each slot must look like "11:30 AM"',
      },
    },
  },
  { _id: false }
);

const doctorSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    department: { type: String, required: true, trim: true, maxlength: 80, index: true },
    specialization: { type: String, required: true, trim: true, maxlength: 120 },
    consultationFee: { type: Number, required: true, min: 0 },
    availability: { type: [availabilitySchema], default: [] },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const Doctor = model('Doctor', doctorSchema);
