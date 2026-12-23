import bcrypt from 'bcryptjs';
import { Doctor } from '../models/Doctor.js';
import { User } from '../models/User.js';
import { Appointment } from '../models/Appointment.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ACTIVE_STATUSES, todayString } from '../utils/time.js';
import { getDoctorSlots } from '../services/appointmentService.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listDoctors = asyncHandler(async (req, res) => {
  const { department, search, active } = req.query;
  const isAdmin = req.user.role === 'admin';

  const filter = {};
  if (!isAdmin) filter.isActive = true;
  else if (active !== undefined) filter.isActive = active === 'true';
  if (department) filter.department = new RegExp(`^${escapeRegex(department)}$`, 'i');
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ fullName: rx }, { specialization: rx }];
  }

  let query = Doctor.find(filter).sort({ fullName: 1 });
  if (isAdmin) query = query.populate('userId', 'email isActive');
  res.json({ data: await query });
});

export const getDoctor = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  let query = Doctor.findById(req.params.id);
  if (isAdmin) query = query.populate('userId', 'email isActive');
  const doctor = await query;

  if (!doctor || (!isAdmin && !doctor.isActive)) {
    throw new AppError(404, 'Doctor not found', 'DOCTOR_NOT_FOUND');
  }
  res.json({ data: doctor });
});

export const createDoctor = asyncHandler(async (req, res) => {
  const { email, password, isActive, ...profile } = req.body;

  if (await User.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists', 'EMAIL_TAKEN');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ role: 'doctor', email, passwordHash, isActive });

  let doctor;
  try {
    doctor = await Doctor.create({ ...profile, isActive, userId: user._id });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }
  res.status(201).json({ data: doctor });
});

export const updateDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new AppError(404, 'Doctor not found', 'DOCTOR_NOT_FOUND');

  const { isActive, ...fields } = req.body;
  Object.assign(doctor, fields);

  // Deactivating a doctor also disables their login, so both flags stay in step.
  if (isActive !== undefined) {
    doctor.isActive = isActive;
    await User.updateOne({ _id: doctor.userId }, { $set: { isActive } });
  }

  await doctor.save();
  res.json({ data: doctor });
});

export const deleteDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw new AppError(404, 'Doctor not found', 'DOCTOR_NOT_FOUND');

  const hasUpcoming = await Appointment.exists({
    doctorId: doctor._id,
    status: { $in: ACTIVE_STATUSES },
    appointmentDate: { $gte: todayString() },
  });
  if (hasUpcoming) {
    throw new AppError(
      409,
      'This doctor has upcoming pending or approved appointments. Cancel or reassign them first, or deactivate the doctor instead.',
      'DOCTOR_HAS_ACTIVE_APPOINTMENTS'
    );
  }

  await Promise.all([Doctor.deleteOne({ _id: doctor._id }), User.deleteOne({ _id: doctor.userId })]);
  res.status(204).end();
});

export const getSlots = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor || !doctor.isActive) throw new AppError(404, 'Doctor not found', 'DOCTOR_NOT_FOUND');

  const { date } = req.query;
  const result = await getDoctorSlots(doctor, date);
  res.json({ data: { doctorId: doctor._id, date, ...result } });
});
