import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Doctor } from '../models/Doctor.js';
import { Patient } from '../models/Patient.js';
import { Appointment } from '../models/Appointment.js';
import { Consultation, DEMO_DISCLAIMER } from '../models/Consultation.js';

// All demo appointments are placed relative to this date (a Monday).
// Change it if you want the demo data to land on different days.
const SEED_BASE_DATE = '2026-12-28';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MORNING = ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM'];
const AFTERNOON = ['02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM'];
const ALL_SLOTS = [...MORNING, ...AFTERNOON];
const weekly = (slots) => WEEKDAYS.map((day) => ({ day, slots }));

const ADMIN = { email: 'admin@clinic.local', password: 'Admin@123' };

const DOCTORS = [
  {
    email: 'dr.asha.menon@clinic.local',
    password: 'Doctor@123',
    fullName: 'Dr. Asha Menon',
    department: 'Cardiology',
    specialization: 'Interventional Cardiology',
    consultationFee: 800,
    availability: weekly(MORNING),
  },
  {
    email: 'dr.rahul.verma@clinic.local',
    password: 'Doctor@123',
    fullName: 'Dr. Rahul Verma',
    department: 'Dermatology',
    specialization: 'Clinical Dermatology',
    consultationFee: 500,
    availability: weekly(ALL_SLOTS),
  },
  {
    email: 'dr.neha.kulkarni@clinic.local',
    password: 'Doctor@123',
    fullName: 'Dr. Neha Kulkarni',
    department: 'General Medicine',
    specialization: 'Internal Medicine',
    consultationFee: 400,
    availability: weekly(ALL_SLOTS),
  },
];

const PATIENTS = [
  {
    email: 'priya.sharma@example.com',
    password: 'Patient@123',
    fullName: 'Priya Sharma',
    phone: '+1-555-0101',
    address: '12 Lake View Road, Springfield',
    dateOfBirth: '1994-06-14',
    gender: 'female',
  },
  {
    email: 'arjun.patil@example.com',
    password: 'Patient@123',
    fullName: 'Arjun Patil',
    phone: '+1-555-0102',
    address: '47 Oak Street, Riverton',
    dateOfBirth: '1988-11-02',
    gender: 'male',
  },
];

const APPOINTMENTS = [
  { patient: 'priya.sharma@example.com', doctor: 'dr.asha.menon@clinic.local', offset: 0, time: '10:00 AM', reason: 'Routine heart checkup', status: 'approved' },
  { patient: 'arjun.patil@example.com', doctor: 'dr.asha.menon@clinic.local', offset: 1, time: '11:00 AM', reason: 'Chest discomfort follow-up', status: 'pending' },
  { patient: 'priya.sharma@example.com', doctor: 'dr.rahul.verma@clinic.local', offset: 2, time: '02:00 PM', reason: 'Skin rash review', status: 'pending' },
  { patient: 'arjun.patil@example.com', doctor: 'dr.neha.kulkarni@clinic.local', offset: 3, time: '09:30 AM', reason: 'Fever and cough', status: 'approved' },
  { patient: 'arjun.patil@example.com', doctor: 'dr.rahul.verma@clinic.local', offset: 5, time: '09:00 AM', reason: 'Acne consultation', status: 'rejected' },
  { patient: 'priya.sharma@example.com', doctor: 'dr.neha.kulkarni@clinic.local', offset: -7, time: '10:30 AM', reason: 'Annual physical', status: 'completed' },
];

const CONSULTATIONS = {
  'priya.sharma@example.com|dr.neha.kulkarni@clinic.local|-7': {
    notes: 'Blood pressure within normal range. Patient reports good sleep and regular exercise.',
    diagnosis: 'Healthy adult, no acute findings',
    prescriptions: [
      { medicine: 'Vitamin D3 (demo)', dosage: '1000 IU', frequency: 'Once daily', duration: '30 days' },
    ],
  },
};

function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d + n);
  const pad = (v) => String(v).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function ensureUser({ email, password, role }) {
  const passwordHash = await bcrypt.hash(password, 12);
  return User.findOneAndUpdate(
    { email },
    { $setOnInsert: { email, role, passwordHash, isActive: true } },
    { upsert: true, new: true }
  );
}

async function ensureDoctor(user, data) {
  return Doctor.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        userId: user._id,
        fullName: data.fullName,
        department: data.department,
        specialization: data.specialization,
        consultationFee: data.consultationFee,
        availability: data.availability,
        isActive: true,
      },
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
}

async function ensurePatient(user, data) {
  return Patient.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        userId: user._id,
        fullName: data.fullName,
        phone: data.phone,
        address: data.address,
        dateOfBirth: new Date(data.dateOfBirth),
        gender: data.gender,
      },
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
}

async function main() {
  if (env.nodeEnv === 'production') {
    console.error('Refusing to seed demo accounts when NODE_ENV=production.');
    process.exit(1);
  }

  await connectDB(env.mongoUri);

  await ensureUser({ ...ADMIN, role: 'admin' });

  const doctorsByEmail = {};
  for (const data of DOCTORS) {
    const user = await ensureUser({ ...data, role: 'doctor' });
    doctorsByEmail[data.email] = await ensureDoctor(user, data);
  }

  const patientsByEmail = {};
  for (const data of PATIENTS) {
    const user = await ensureUser({ ...data, role: 'patient' });
    patientsByEmail[data.email] = await ensurePatient(user, data);
  }

  for (const item of APPOINTMENTS) {
    const patient = patientsByEmail[item.patient];
    const doctor = doctorsByEmail[item.doctor];
    const appointmentDate = addDays(SEED_BASE_DATE, item.offset);

    const exists = await Appointment.findOne({
      patientId: patient._id,
      doctorId: doctor._id,
      appointmentDate,
      appointmentTime: item.time,
    });
    if (exists) continue;

    try {
      const appointment = await Appointment.create({
        patientId: patient._id,
        doctorId: doctor._id,
        appointmentDate,
        appointmentTime: item.time,
        reason: item.reason,
        status: item.status,
      });

      const consultData = CONSULTATIONS[`${item.patient}|${item.doctor}|${item.offset}`];
      if (item.status === 'completed' && consultData) {
        await Consultation.updateOne(
          { appointmentId: appointment._id },
          {
            $setOnInsert: {
              appointmentId: appointment._id,
              doctorId: doctor._id,
              patientId: patient._id,
              disclaimer: DEMO_DISCLAIMER,
              ...consultData,
            },
          },
          { upsert: true }
        );
      }
    } catch (err) {
      if (err.code === 11000) {
        console.warn(`Skipped ${appointmentDate} ${item.time}: slot already held by another active booking.`);
      } else {
        throw err;
      }
    }
  }

  console.log('\nDemo accounts (non-production only):');
  console.table([
    { role: 'admin', email: ADMIN.email, password: ADMIN.password },
    ...DOCTORS.map((d) => ({ role: 'doctor', email: d.email, password: d.password })),
    ...PATIENTS.map((p) => ({ role: 'patient', email: p.email, password: p.password })),
  ]);
  console.log('Seed complete. Safe to re-run; existing records are kept.');
}

main()
  .catch(async (err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
