import { Appointment } from '../models/Appointment.js';
import { Consultation } from '../models/Consultation.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertAppointmentAccess } from '../services/appointmentService.js';

async function loadAppointment(id) {
  const appointment = await Appointment.findById(id);
  if (!appointment) throw new AppError(404, 'Appointment not found', 'APPOINTMENT_NOT_FOUND');
  return appointment;
}

// Returns null (not an error) when no consultation has been written yet.
export const getConsultation = asyncHandler(async (req, res) => {
  const appointment = await loadAppointment(req.params.appointmentId);
  await assertAppointmentAccess(req.user, appointment);

  const consultation = await Consultation.findOne({ appointmentId: appointment._id });
  res.json({ data: consultation });
});

export const upsertConsultation = asyncHandler(async (req, res) => {
  const appointment = await loadAppointment(req.params.appointmentId);
  await assertAppointmentAccess(req.user, appointment);

  if (!['approved', 'completed'].includes(appointment.status)) {
    throw new AppError(
      409,
      'Consultation notes can only be recorded for approved or completed appointments',
      'CONSULTATION_NOT_ALLOWED'
    );
  }

  const { markCompleted, ...fields } = req.body;
  const consultation = await Consultation.findOneAndUpdate(
    { appointmentId: appointment._id },
    {
      $set: {
        ...fields,
        appointmentId: appointment._id,
        doctorId: appointment.doctorId,
        patientId: appointment.patientId,
      },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  if (markCompleted) {
    await Appointment.updateOne({ _id: appointment._id, status: 'approved' }, { $set: { status: 'completed' } });
  }

  res.json({ data: consultation });
});
