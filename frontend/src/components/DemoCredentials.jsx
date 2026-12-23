// Demo/evaluation helper. Shown in development builds, and in production builds
// only when VITE_SHOW_DEMO=true. Remove this component before a real deployment.
const SHOW_DEMO = import.meta.env.MODE !== 'production' || import.meta.env.VITE_SHOW_DEMO === 'true';

const ACCOUNTS = [
  { role: 'Admin', email: 'admin@clinic.local', password: 'Admin@123' },
  { role: 'Doctor (Cardiology)', email: 'dr.asha.menon@clinic.local', password: 'Doctor@123' },
  { role: 'Doctor (Dermatology)', email: 'dr.rahul.verma@clinic.local', password: 'Doctor@123' },
  { role: 'Patient', email: 'priya.sharma@example.com', password: 'Patient@123' },
  { role: 'Patient', email: 'arjun.patil@example.com', password: 'Patient@123' },
];

export default function DemoCredentials({ onPick }) {
  if (!SHOW_DEMO) return null;

  return (
    <div className="card border-dashed border-amber-300 bg-amber-50">
      <p className="text-sm font-semibold text-amber-900">Demo credentials (evaluation only)</p>
      <p className="mt-1 text-xs text-amber-800">
        Sample accounts seeded into the database. Not for production use.
      </p>
      <ul className="mt-3 space-y-2">
        {ACCOUNTS.map((acc) => (
          <li key={acc.email} className="flex items-center justify-between gap-3 text-xs">
            <span className="text-amber-900">
              <span className="font-medium">{acc.role}:</span> {acc.email} / {acc.password}
            </span>
            <button
              type="button"
              className="rounded border border-amber-400 bg-white px-2 py-1 text-amber-900 hover:bg-amber-100"
              onClick={() => onPick(acc.email, acc.password)}
            >
              Use
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
