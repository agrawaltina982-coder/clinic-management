import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { dashboardApi } from '../../api/services.js';
import { getErrorMessage } from '../../lib/errors.js';
import { formatDate } from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { SkeletonRows } from '../../components/Skeleton.jsx';

function StatCard({ label, value }) {
  return (
    <div className="card">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-slate-800">{value ?? 0}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    dashboardApi
      .get()
      .then(setStats)
      .catch((err) => toast.error(getErrorMessage(err, 'Could not load the dashboard.')));
  }, []);

  if (!stats) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-slate-800">Dashboard</h1>
        <SkeletonRows rows={5} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-800">Dashboard</h1>
        <div className="flex gap-2">
          <Link to="/admin/doctors" className="btn-secondary">Manage doctors</Link>
          <Link to="/admin/appointments" className="btn-secondary">All appointments</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Patients" value={stats.totalPatients} />
        <StatCard label="Doctors" value={stats.totalDoctors} />
        <StatCard label="Appointments" value={stats.totalAppointments} />
        <StatCard label="Pending" value={stats.pendingAppointments} />
        <StatCard label="Completed" value={stats.completedAppointments} />
      </div>

      <div className="card">
        <h2 className="mb-4 font-semibold text-slate-800">Recent appointments</h2>
        {stats.recentAppointments.length === 0 ? (
          <EmptyState title="No appointments yet" message="Bookings will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b text-left text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Patient</th>
                  <th className="py-2 pr-4">Doctor</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentAppointments.map((a) => (
                  <tr key={a._id} className="border-b last:border-0">
                    <td className="py-2 pr-4">{a.patientId?.fullName ?? 'Removed patient'}</td>
                    <td className="py-2 pr-4">{a.doctorId?.fullName ?? 'Removed doctor'}</td>
                    <td className="py-2 pr-4">{formatDate(a.appointmentDate)}</td>
                    <td className="py-2 pr-4">{a.appointmentTime}</td>
                    <td className="py-2"><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
