import mongoose from 'mongoose';

const { Schema, model, Types } = mongoose;

export const DEMO_DISCLAIMER =
  'Demo only. Prescriptions here are sample data for evaluation and are not medical advice.';

const prescriptionSchema = new Schema(
  {
    medicine: { type: String, required: true, trim: true, maxlength: 120 },
    dosage: { type: String, trim: true, maxlength: 60, default: '' },
    frequency: { type: String, trim: true, maxlength: 60, default: '' },
    duration: { type: String, trim: true, maxlength: 60, default: '' },
  },
  { _id: false }
);

const consultationSchema = new Schema(
  {
    appointmentId: { type: Types.ObjectId, ref: 'Appointment', required: true, unique: true },
    doctorId: { type: Types.ObjectId, ref: 'Doctor', required: true },
    patientId: { type: Types.ObjectId, ref: 'Patient', required: true },
    notes: { type: String, maxlength: 5000, default: '' },
    diagnosis: { type: String, maxlength: 1000, default: '' },
    prescriptions: { type: [prescriptionSchema], default: [] },
    disclaimer: { type: String, default: DEMO_DISCLAIMER },
  },
  { timestamps: true }
);

export const Consultation = model('Consultation', consultationSchema);
