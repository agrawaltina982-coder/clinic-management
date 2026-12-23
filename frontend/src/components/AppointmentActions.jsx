import { useState } from 'react';
import toast from 'react-hot-toast';
import { appointmentApi } from '../api/services.js';
import { getErrorMessage } from '../lib/errors.js';

// Mirrors the server's transition rules. The server remains the source of truth.
const ACTIONS = {
  pending: [
    { status: 'approved', label: 'Approve', className: 'btn-primary' },
    { status: 'rejected', label: 'Reject', className: 'btn-danger' },
    { status: 'cancelled', label: 'Cancel', className: 'btn-secondary' },
  ],
  approved: [
    { status: 'completed', label: 'Mark completed', className: 'btn-primary' },
    { status: 'cancelled', label: 'Cancel', className: 'btn-secondary' },
  ],
};

export default function AppointmentActions({ appointment, onChanged }) {
  const [busy, setBusy] = useState(false);
  const actions = ACTIONS[appointment.status] || [];

  const run = async (status) => {
    if (status === 'rejected' || status === 'cancelled') {
      if (!window.confirm(`Set this appointment to ${status}? This frees the time slot.`)) return;
    }
    setBusy(true);
    try {
      await appointmentApi.setStatus(appointment._id, status);
      toast.success(`Appointment ${status}`);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  if (!actions.length) return <span className="text-xs text-slate-400">No actions</span>;

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => (
        <button
          key={action.status}
          type="button"
          disabled={busy}
          onClick={() => run(action.status)}
          className={`${action.className} !px-3 !py-1 text-xs`}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
