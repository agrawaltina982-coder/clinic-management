import { Appointment } from '../models/Appointment.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getProfile } from '../services/profileService.js';
import {
  assertAppointmentAccess,
  bookAppointment,
  canSetStatus,
  changeAppointmentStatus,
} from '../services/appointmentService.js';

const POPULATE = [
  { path: 'patientId', select: 'fullName phone' },
  { path: 'doctorId', select: 'fullName department consultationFee' },
];

export const createAppointment = asyncHandler(async (req, res) => {
  const patient = await getProfile(req.user);
  if (!patient) throw new AppError(403, 'Only patients can book appointments', 'PROFILE_MISSING');

  const appointment = await bookAppointment({ patientId: patient._id, ...req.body });
  res.status(201).json({ data: appointment });
});

export const listAppointments = asyncHandler(async (req, res) => {
  const { status, date, page, limit } = req.query;
  const filter = {};

  if (req.user.role !== 'admin') {
    const profile = await getProfile(req.user);
    if (!profile) return res.json({ data: [], pagination: { page, limit, total: 0 } });
    filter[req.user.role === 'patient' ? 'patientId' : 'doctorId'] = profile._id;
  }
  if (status) filter.status = status;
  if (date) filter.appointmentDate = date;

  const [data, total] = await Promise.all([
    Appointment.find(filter)
      .sort({ appointmentDate: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(POPULATE),
    Appointment.countDocuments(filter),
  ]);
  res.json({ data, pagination: { page, limit, total } });
});

export const getAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) throw new AppError(404, 'Appointment not found', 'APPOINTMENT_NOT_FOUND');

  await assertAppointmentAccess(req.user, appointment);
  await appointment.populate(POPULATE);
  res.json({ data: appointment });
});

// Approve or reject (doctor), complete or cancel (doctor/admin), cancel (patient).
export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) throw new AppError(404, 'Appointment not found', 'APPOINTMENT_NOT_FOUND');

  await assertAppointmentAccess(req.user, appointment);

  const { status } = req.body;
  if (!canSetStatus(req.user.role, status)) {
    throw new AppError(403, `Your role cannot set the status to ${status}`, 'FORBIDDEN_TRANSITION');
  }

  const updated = await changeAppointmentStatus(appointment, status);
  res.json({ data: updated });
});
