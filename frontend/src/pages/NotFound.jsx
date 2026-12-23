import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="card text-center">
        <p className="text-4xl font-semibold text-slate-300">404</p>
        <p className="mt-2 text-slate-700">That page doesn&apos;t exist.</p>
        <Link to="/" className="btn-primary mt-4">Go home</Link>
      </div>
    </div>
  );
}
