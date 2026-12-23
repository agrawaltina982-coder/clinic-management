import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { appointmentApi } from '../../api/services.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage } from '../../lib/errors.js';
import { formatDate } from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { SkeletonRows } from '../../components/Skeleton.jsx';

export default function PatientHome() {
  const { profile } = useAuth();
  const [appointments, setAppointments] = useState(null);

  useEffect(() => {
    appointmentApi
      .list({ limit: 5 })
      .then((r) => setAppointments(r.data))
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Could not load your appointments.'));
        setAppointments([]);
      });
  }, []);

  const firstName = profile?.fullName?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">Hello, {firstName}</h1>
          <p className="text-sm text-slate-500">Here are your most recent appointments.</p>
        </div>
        <Link to="/patient/book" className="btn-primary">Book an appointment</Link>
      </div>

      {appointments === null ? (
        <SkeletonRows rows={3} />
      ) : appointments.length === 0 ? (
        <EmptyState
          title="No appointments yet"
          message="Book your first visit with one of our doctors."
          action={<Link to="/patient/book" className="btn-primary">Book now</Link>}
        />
      ) : (
        <div className="space-y-3">
          {appointments.map((a) => (
            <div key={a._id} className="card flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-slate-800">{a.doctorId?.fullName ?? 'Doctor unavailable'}</p>
                <p className="text-sm text-slate-500">
                  {formatDate(a.appointmentDate)} at {a.appointmentTime}
                </p>
              </div>
              <StatusBadge status={a.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
