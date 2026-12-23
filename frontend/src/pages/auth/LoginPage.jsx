import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext.jsx';
import { homePathFor } from '../../components/RouteGuard.jsx';
import DemoCredentials from '../../components/DemoCredentials.jsx';
import { getErrorMessage } from '../../lib/errors.js';

const ROLE_LABELS = { patient: 'Patient', doctor: 'Doctor', admin: 'Admin' };

export default function LoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  // The role chosen on the welcome page, e.g. /login?as=doctor
  const requestedRole = ROLE_LABELS[params.get('as')] ? params.get('as') : null;
  const roleLabel = requestedRole ? ROLE_LABELS[requestedRole] : null;

  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(form.email, form.password);

      if (requestedRole && user.role !== requestedRole) {
        await logout();
        setError(
          `This is a ${ROLE_LABELS[user.role]} account. Go back and choose "${ROLE_LABELS[user.role]}" to sign in.`
        );
        return;
      }

      toast.success(`Welcome, ${ROLE_LABELS[user.role]}`);
      navigate(homePathFor(user.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Sign-in failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="card">
          <Link to="/" className="text-sm text-brand-700 hover:underline">← Choose a different role</Link>
          <h1 className="mt-3 text-xl font-semibold text-slate-800">
            {roleLabel ? `Sign in as ${roleLabel}` : 'Sign in'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {roleLabel ? `Use your ${roleLabel.toLowerCase()} account.` : 'Access your clinic account.'}
          </p>

          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="username"
                className="input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                className="input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

            <button type="submit" className="btn-primary w-full" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {requestedRole !== 'admin' && requestedRole !== 'doctor' && (
            <p className="mt-4 text-center text-sm text-slate-600">
              New patient?{' '}
              <Link to="/register" className="font-medium text-brand-700 hover:underline">Create an account</Link>
            </p>
          )}
        </div>

        <DemoCredentials onPick={(email, password) => setForm({ email, password })} />
      </div>
    </div>
  );
}
