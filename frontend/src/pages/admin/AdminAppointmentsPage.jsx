import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { appointmentApi } from '../../api/services.js';
import { getErrorMessage } from '../../lib/errors.js';
import { formatDate } from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import AppointmentActions from '../../components/AppointmentActions.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { SkeletonRows } from '../../components/Skeleton.jsx';

const STATUSES = ['', 'pending', 'approved', 'rejected', 'cancelled', 'completed'];

export default function AdminAppointmentsPage() {
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [result, setResult] = useState(null);
  const [version, setVersion] = useState(0); // bump to force a reload

  useEffect(() => {
    setResult(null);
    appointmentApi
      .list({ status: status || undefined, date: date || undefined, limit: 50 })
      .then(setResult)
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Could not load appointments.'));
        setResult({ data: [] });
      });
  }, [status, date, version]);

  const reload = () => setVersion((v) => v + 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold text-slate-800">Appointments</h1>
        <div className="flex flex-wrap gap-3">
          <div>
            <label className="label">Status</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s || 'All statuses'}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {(status || date) && (
            <div className="flex items-end">
              <button className="btn-secondary" onClick={() => { setStatus(''); setDate(''); }}>Clear</button>
            </div>
          )}
        </div>
      </div>

      {!result ? (
        <SkeletonRows />
      ) : result.data.length === 0 ? (
        <EmptyState title="No appointments match these filters" />
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="min-w-full text-sm">
            <thead className="border-b bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Doctor</th>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((a) => (
                <tr key={a._id} className="border-b align-top last:border-0">
                  <td className="px-4 py-3">{a.patientId?.fullName ?? 'Removed patient'}</td>
                  <td className="px-4 py-3">{a.doctorId?.fullName ?? 'Removed doctor'}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {formatDate(a.appointmentDate)}
                    <div className="text-xs text-slate-500">{a.appointmentTime}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{a.reason}</td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3">
                    <AppointmentActions appointment={a} onChanged={reload} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
