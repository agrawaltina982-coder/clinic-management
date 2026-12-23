import { Patient } from '../models/Patient.js';
import { Appointment } from '../models/Appointment.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getProfile } from '../services/profileService.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listPatients = asyncHandler(async (req, res) => {
  const { search, page, limit } = req.query;
  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ fullName: rx }, { phone: rx }];
  }

  const [data, total] = await Promise.all([
    Patient.find(filter)
      .sort({ fullName: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('userId', 'email isActive'),
    Patient.countDocuments(filter),
  ]);
  res.json({ data, pagination: { page, limit, total } });
});

export const getMyPatientProfile = asyncHandler(async (req, res) => {
  const profile = await getProfile(req.user);
  if (!profile) throw new AppError(404, 'Patient profile not found', 'PROFILE_MISSING');
  res.json({ data: profile });
});

export const updateMyPatientProfile = asyncHandler(async (req, res) => {
  const profile = await getProfile(req.user);
  if (!profile) throw new AppError(404, 'Patient profile not found', 'PROFILE_MISSING');

  Object.assign(profile, req.body);
  await profile.save();
  res.json({ data: profile });
});

// Admins see any patient. Doctors see only patients they have an appointment with.
// Patients see only their own record.
export const getPatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id).populate('userId', 'email isActive');
  if (!patient) throw new AppError(404, 'Patient not found', 'PATIENT_NOT_FOUND');

  const { role } = req.user;
  if (role !== 'admin') {
    const profile = await getProfile(req.user);
    let allowed = false;
    if (profile && role === 'patient') {
      allowed = String(profile._id) === String(patient._id);
    } else if (profile && role === 'doctor') {
      allowed = Boolean(await Appointment.exists({ patientId: patient._id, doctorId: profile._id }));
    }
    if (!allowed) throw new AppError(403, 'You do not have access to this patient record', 'FORBIDDEN');
  }

  res.json({ data: patient });
});
