import LandingPage from './pages/LandingPage.jsx';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { GuestOnly, RequireRole, homePathFor } from './components/RouteGuard.jsx';
import AppLayout from './components/AppLayout.jsx';
import { FullPageSpinner } from './components/Spinner.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import DoctorsPage from './pages/admin/DoctorsPage.jsx';
import PatientsPage from './pages/admin/PatientsPage.jsx';
import AdminAppointmentsPage from './pages/admin/AdminAppointmentsPage.jsx';
import DoctorAppointmentsPage from './pages/doctor/DoctorAppointmentsPage.jsx';
import ConsultationPage from './pages/doctor/ConsultationPage.jsx';
import PatientHome from './pages/patient/PatientHome.jsx';
import BookAppointmentPage from './pages/patient/BookAppointmentPage.jsx';
import MyAppointmentsPage from './pages/patient/MyAppointmentsPage.jsx';
import ProfilePage from './pages/patient/ProfilePage.jsx';
import NotFound from './pages/NotFound.jsx';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageSpinner />;
  return <Navigate to={user ? homePathFor(user.role) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<RequireRole roles={['admin', 'doctor', 'patient']} />}>
        <Route element={<AppLayout />}>
          <Route element={<RequireRole roles={['admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/doctors" element={<DoctorsPage />} />
            <Route path="/admin/patients" element={<PatientsPage />} />
            <Route path="/admin/appointments" element={<AdminAppointmentsPage />} />
          </Route>

          <Route element={<RequireRole roles={['doctor']} />}>
            <Route path="/doctor" element={<DoctorAppointmentsPage />} />
            <Route path="/doctor/consultations/:appointmentId" element={<ConsultationPage />} />
          </Route>

          <Route element={<RequireRole roles={['patient']} />}>
            <Route path="/patient" element={<PatientHome />} />
            <Route path="/patient/book" element={<BookAppointmentPage />} />
            <Route path="/patient/appointments" element={<MyAppointmentsPage />} />
            <Route path="/patient/profile" element={<ProfilePage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
