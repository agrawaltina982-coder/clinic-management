import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { patientApi } from '../../api/services.js';
import { getErrorMessage } from '../../lib/errors.js';
import { formatDate } from '../../lib/format.js';
import EmptyState from '../../components/EmptyState.jsx';
import { SkeletonRows } from '../../components/Skeleton.jsx';

const LIMIT = 20;

export default function PatientsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);

  useEffect(() => {
    setResult(null);
    const timer = setTimeout(() => {
      patientApi
        .list({ search: search || undefined, page, limit: LIMIT })
        .then(setResult)
        .catch((err) => {
          toast.error(getErrorMessage(err, 'Could not load patients.'));
          setResult({ data: [], pagination: { page, limit: LIMIT, total: 0 } });
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [search, page]);

  const totalPages = result ? Math.max(1, Math.ceil(result.pagination.total / LIMIT)) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-800">Patients</h1>
        <input
          className="input max-w-xs"
          placeholder="Search by name or phone"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
        />
      </div>

      {!result ? (
        <SkeletonRows />
      ) : result.data.length === 0 ? (
        <EmptyState title="No patients found" message={search ? 'Try a different search.' : 'Patients appear here after they register.'} />
      ) : (
        <>
          <div className="card overflow-x-auto p-0">
            <table className="min-w-full text-sm">
              <thead className="border-b bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Date of birth</th>
                  <th className="px-4 py-3">Gender</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((p) => (
                  <tr key={p._id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium text-slate-800">{p.fullName}</td>
                    <td className="px-4 py-3 text-slate-500">{p.userId?.email ?? '—'}</td>
                    <td className="px-4 py-3">{p.phone || '—'}</td>
                    <td className="px-4 py-3">{p.dateOfBirth ? formatDate(p.dateOfBirth.slice(0, 10)) : '—'}</td>
                    <td className="px-4 py-3 capitalize">{p.gender?.replace('_', ' ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>
              Page {page} of {totalPages} · {result.pagination.total} patients
            </span>
            <div className="flex gap-2">
              <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </>
      )}

      <p className="text-xs text-slate-400">
        Need an appointment view for a patient? <Link className="underline" to="/admin/appointments">Open appointments</Link>.
      </p>
    </div>
  );
}
