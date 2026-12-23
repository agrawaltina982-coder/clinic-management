import { Doctor } from '../models/Doctor.js';
import { Patient } from '../models/Patient.js';

// Returns the Patient or Doctor profile linked to a user, or null (admins have none).
export async function getProfile(user) {
  if (user.role === 'patient') return Patient.findOne({ userId: user._id });
  if (user.role === 'doctor') return Doctor.findOne({ userId: user._id });
  return null;
}
