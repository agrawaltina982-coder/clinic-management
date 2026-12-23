import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import * as schemas from '../validators/schemas.js';
import * as auth from '../controllers/authController.js';
import * as doctors from '../controllers/doctorController.js';
import * as patients from '../controllers/patientController.js';
import * as appointments from '../controllers/appointmentController.js';
import * as consultations from '../controllers/consultationController.js';
import { getDashboard } from '../controllers/dashboardController.js';

const router = Router();

const adminOnly = [authenticate, authorize('admin')];
const doctorOnly = [authenticate, authorize('doctor')];
const patientOnly = [authenticate, authorize('patient')];

// Auth
router.post('/auth/register', validate(schemas.registerSchema), auth.register);
router.post('/auth/login', validate(schemas.loginSchema), auth.login);
router.post('/auth/refresh', validate(schemas.refreshSchema), auth.refresh);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', authenticate, auth.me);

// Doctors
router.get('/doctors', authenticate, validate(schemas.doctorListQuery, 'query'), doctors.listDoctors);
router.post('/doctors', ...adminOnly, validate(schemas.doctorCreateSchema), doctors.createDoctor);
router.get('/doctors/:id', authenticate, doctors.getDoctor);
router.patch('/doctors/:id', ...adminOnly, validate(schemas.doctorUpdateSchema), doctors.updateDoctor);
router.delete('/doctors/:id', ...adminOnly, doctors.deleteDoctor);
router.get('/doctors/:id/slots', authenticate, validate(schemas.slotsQuery, 'query'), doctors.getSlots);

// Patients (/me routes are declared before /:id so they are not captured by it)
router.get('/patients', ...adminOnly, validate(schemas.patientListQuery, 'query'), patients.listPatients);
router.get('/patients/me', ...patientOnly, patients.getMyPatientProfile);
router.patch('/patients/me', ...patientOnly, validate(schemas.patientUpdateSchema), patients.updateMyPatientProfile);
router.get('/patients/:id', authenticate, patients.getPatient);

// Appointments
router.post('/appointments', ...patientOnly, validate(schemas.appointmentCreateSchema), appointments.createAppointment);
router.get('/appointments', authenticate, validate(schemas.appointmentListQuery, 'query'), appointments.listAppointments);
router.get('/appointments/:id', authenticate, appointments.getAppointment);
router.patch(
  '/appointments/:id/status',
  authenticate,
  validate(schemas.statusSchema),
  appointments.updateAppointmentStatus
);

// Consultations
router.get('/appointments/:appointmentId/consultation', authenticate, consultations.getConsultation);
router.put(
  '/appointments/:appointmentId/consultation',
  ...doctorOnly,
  validate(schemas.consultationSchema),
  consultations.upsertConsultation
);

// Admin
router.get('/admin/dashboard', ...adminOnly, getDashboard);

export default router;
