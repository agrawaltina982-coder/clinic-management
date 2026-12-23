import { Appointment } from '../models/Appointment.js';
import { Doctor } from '../models/Doctor.js';
import { AppError } from '../utils/AppError.js';
import { ACTIVE_STATUSES, isPastSlot, weekdayOf } from '../utils/time.js';
import { getProfile } from './profileService.js';

const TRANSITIONS = {
  pending: ['approved', 'rejected', 'cancelled'],
  approved: ['completed', 'cancelled'],
  rejected: [],
  cancelled: [],
  completed: [],
};

const DOCTOR_STATUSES = ['approved', 'rejected', 'completed', 'cancelled'];

export function canSetStatus(role, nextStatus) {
  if (role === 'admin') return true;
  if (role === 'doctor') return DOCTOR_STATUSES.includes(nextStatus);
  if (role === 'patient') return nextStatus === 'cancelled';
  return false;
}

// Admins see everything. Patients and doctors see only appointments that belong to them.
export async function assertAppointmentAccess(user, appointment) {
  if (user.role === 'admin') return;
  const profile = await getProfile(user);
  if (!profile) {
    throw new AppError(403, 'No profile is linked to this account', 'PROFILE_MISSING');
  }
  const ownerId = user.role === 'patient' ? appointment.patientId : appointment.doctorId;
  if (String(ownerId) !== String(profile._id)) {
    throw new AppError(403, 'You do not have access to this appointment', 'FORBIDDEN');
  }
}

export function assertSlotIsBookable(doctor, appointmentDate, appointmentTime) {
  const day = doctor.availability.find((entry) => entry.day === weekdayOf(appointmentDate));
  if (!day || !day.slots.includes(appointmentTime)) {
    throw new AppError(422, 'The doctor is not available at that date and time', 'SLOT_NOT_IN_AVAILABILITY');
  }
  if (isPastSlot(appointmentDate, appointmentTime)) {
    throw new AppError(422, 'That appointment time has already passed', 'SLOT_IN_PAST');
  }
}

// Two checks run here. The application check gives a clear message. The unique
// partial index is the real guarantee: if two requests race, one insert fails with
// code 11000, which is turned into a 409.
export async function bookAppointment({ patientId, doctorId, appointmentDate, appointmentTime, reason }) {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isActive) {
    throw new AppError(404, 'Doctor not found or not accepting bookings', 'DOCTOR_NOT_FOUND');
  }

  assertSlotIsBookable(doctor, appointmentDate, appointmentTime);

  const patientClash = await Appointment.exists({
    patientId,
    appointmentDate,
    appointmentTime,
    status: { $in: ACTIVE_STATUSES },
  });
  if (patientClash) {
    throw new AppError(409, 'You already have an appointment at this time', 'PATIENT_DOUBLE_BOOKED');
  }

  try {
    return await Appointment.create({
      patientId,
      doctorId,
      appointmentDate,
      appointmentTime,
      reason,
      status: 'pending',
    });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern && err.keyPattern.doctorId) {
      throw new AppError(409, 'This slot was just booked. Please choose another time.', 'SLOT_ALREADY_BOOKED');
    }
    throw err;
  }
}

export async function getDoctorSlots(doctor, date, now = new Date()) {
  const weekday = weekdayOf(date);
  const day = doctor.availability.find((entry) => entry.day === weekday);
  if (!day) return { weekday, slots: [] };

  const booked = await Appointment.find({
    doctorId: doctor._id,
    appointmentDate: date,
    status: { $in: ACTIVE_STATUSES },
  })
    .select('appointmentTime')
    .lean();
  const bookedTimes = new Set(booked.map((b) => b.appointmentTime));

  return {
    weekday,
    slots: day.slots.map((time) => ({
      time,
      status: isPastSlot(date, time, now) ? 'past' : bookedTimes.has(time) ? 'booked' : 'available',
    })),
  };
}

export async function changeAppointmentStatus(appointment, nextStatus) {
  const allowed = TRANSITIONS[appointment.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      409,
      `Cannot change status from ${appointment.status} to ${nextStatus}`,
      'INVALID_TRANSITION'
    );
  }

  // Conditional update: succeeds only if the status is still what we read.
  const result = await Appointment.updateOne(
    { _id: appointment._id, status: appointment.status },
    { $set: { status: nextStatus } }
  );
  if (result.matchedCount === 0) {
    throw new AppError(409, 'This appointment changed while you were viewing it. Refresh and try again.', 'STATUS_CONFLICT');
  }
  return Appointment.findById(appointment._id);
}
