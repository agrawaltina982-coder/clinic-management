import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { appointmentApi } from '../../api/services.js';
import { getErrorMessage } from '../../lib/errors.js';
import { formatDate } from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { SkeletonRows } from '../../components/Skeleton.jsx';

const STATUSES = ['', 'pending', 'approved', 'completed', 'rejected', 'cancelled'];

export default function MyAppointmentsPage() {
  const [status, setStatus] = useState('');
  const [result, setResult] = useState(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    setResult(null);
    appointmentApi
      .list({ status: status || undefined, limit: 50 })
      .then(setResult)
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Could not load your appointments.'));
        setResult({ data: [] });
      });
  }, [status, version]);

  const cancel = async (appointment) => {
    if (!window.confirm('Cancel this appointment? The time slot will be released.')) return;
    try {
      await appointmentApi.setStatus(appointment._id, 'cancelled');
      toast.success('Appointment cancelled');
      setVersion((v) => v + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold text-slate-800">My appointments</h1>
        <div>
          <label className="label">Status</label>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s || 'All statuses'}</option>
            ))}
          </select>
        </div>
      </div>

      {!result ? (
        <SkeletonRows />
      ) : result.data.length === 0 ? (
        <EmptyState title="No appointments found" />
      ) : (
        <div className="space-y-3">
          {result.data.map((a) => (
            <div key={a._id} className="card flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-medium text-slate-800">{a.doctorId?.fullName ?? 'Doctor unavailable'}</p>
                <p className="text-sm text-slate-500">
                  {a.doctorId?.department ?? ''} · {formatDate(a.appointmentDate)} at {a.appointmentTime}
                </p>
                <p className="text-sm text-slate-600">{a.reason}</p>
                <div className="mt-2"><StatusBadge status={a.status} /></div>
              </div>
              {['pending', 'approved'].includes(a.status) && (
                <button className="btn-secondary !px-3 !py-1 text-xs" onClick={() => cancel(a)}>
                  Cancel appointment
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
