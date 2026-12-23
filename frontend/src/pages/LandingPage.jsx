import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { homePathFor } from '../components/RouteGuard.jsx';
import { FullPageSpinner } from '../components/Spinner.jsx';

const ROLES = [
  {
    key: 'patient',
    title: 'Patient',
    text: 'Book appointments, view your visit history, and update your profile.',
  },
  {
    key: 'doctor',
    title: 'Doctor',
    text: 'See your appointments, approve visits, and write consultation notes.',
  },
  {
    key: 'admin',
    title: 'Admin',
    text: 'Manage doctors, patients, and all appointments from the dashboard.',
  },
];

export default function LandingPage() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  if (loading) return <FullPageSpinner />;

  const onSignOut = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-50 to-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <span className="text-lg font-semibold text-brand-700">Mini Clinic</span>
        {user && (
          <div className="flex gap-2">
            <Link to={homePathFor(user.role)} className="btn-primary">Go to dashboard</Link>
            <button type="button" onClick={onSignOut} className="btn-secondary">Sign out</button>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 text-center">
        <h1 className="text-4xl font-bold text-slate-900 sm:text-5xl">Welcome to Mini Clinic</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
          {user
            ? `You are signed in as ${user.role}. Open your dashboard, or sign out to switch roles.`
            : 'Choose how you want to continue.'}
        </p>

        {!user && (
          <div className="mt-12 grid gap-6 text-left sm:grid-cols-3">
            {ROLES.map((role) => (
              <div key={role.key} className="card flex flex-col">
                <h2 className="text-xl font-semibold text-slate-800">I am a {role.title}</h2>
                <p className="mt-2 flex-1 text-sm text-slate-600">{role.text}</p>
                <div className="mt-5 flex flex-col gap-2">
                  <Link to={`/login?as=${role.key}`} className="btn-primary">
                    Sign in as {role.title}
                  </Link>
                  {role.key === 'patient' && (
                    <Link to="/register" className="btn-secondary">New patient? Create account</Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        Mini Clinic Management System · Demo project
      </footer>
    </div>
  );
}
