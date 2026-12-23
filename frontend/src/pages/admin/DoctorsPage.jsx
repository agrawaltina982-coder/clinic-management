import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { doctorApi } from '../../api/services.js';
import { getErrorMessage } from '../../lib/errors.js';
import { formatMoney } from '../../lib/format.js';
import EmptyState from '../../components/EmptyState.jsx';
import { SkeletonRows } from '../../components/Skeleton.jsx';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DEFAULT_SLOTS = '09:00 AM, 09:30 AM, 10:00 AM, 10:30 AM, 11:00 AM, 11:30 AM';

// One shared slot list applies to every selected weekday. When editing a doctor whose
// days have different slots, this form shows the first day's slots.
function DoctorForm({ doctor, onSaved, onCancel }) {
  const isEdit = Boolean(doctor);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: doctor?.fullName ?? '',
    email: '',
    password: '',
    department: doctor?.department ?? '',
    specialization: doctor?.specialization ?? '',
    consultationFee: doctor?.consultationFee ?? '',
    days: doctor ? doctor.availability.map((a) => a.day) : WEEKDAYS,
    slotsText: doctor?.availability?.[0]?.slots?.join(', ') || DEFAULT_SLOTS,
  });

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const toggleDay = (day) =>
    setForm((f) => ({
      ...f,
      days: f.days.includes(day) ? f.days.filter((d) => d !== day) : [...f.days, day],
    }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const slots = form.slotsText.split(',').map((s) => s.trim()).filter(Boolean);
    if (form.days.length && !slots.length) {
      toast.error('Add at least one time slot, or deselect every day.');
      return;
    }

    const payload = {
      fullName: form.fullName,
      department: form.department,
      specialization: form.specialization,
      consultationFee: Number(form.consultationFee),
      availability: form.days.map((day) => ({ day, slots })),
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await doctorApi.update(doctor._id, payload);
        toast.success('Doctor updated');
      } else {
        await doctorApi.create({ ...payload, email: form.email, password: form.password, isActive: true });
        toast.success('Doctor added');
      }
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="card grid grid-cols-1 gap-4 sm:grid-cols-2">
      <h2 className="sm:col-span-2 font-semibold text-slate-800">
        {isEdit ? `Edit ${doctor.fullName}` : 'Add a doctor'}
      </h2>

      <div>
        <label className="label">Full name</label>
        <input required className="input" value={form.fullName} onChange={set('fullName')} />
      </div>

      {!isEdit && (
        <>
          <div>
            <label className="label">Login email</label>
            <input type="email" required className="input" value={form.email} onChange={set('email')} />
          </div>
          <div>
            <label className="label">Temporary password</label>
            <input type="password" required minLength={8} className="input" value={form.password} onChange={set('password')} />
          </div>
        </>
      )}

      <div>
        <label className="label">Department</label>
        <input required className="input" value={form.department} onChange={set('department')} />
      </div>
      <div>
        <label className="label">Specialization</label>
        <input required className="input" value={form.specialization} onChange={set('specialization')} />
      </div>
      <div>
        <label className="label">Consultation fee</label>
        <input type="number" min="0" step="1" required className="input" value={form.consultationFee} onChange={set('consultationFee')} />
      </div>

      <div className="sm:col-span-2">
        <span className="label">Working days</span>
        <div className="flex flex-wrap gap-3">
          {WEEKDAYS.map((day) => (
            <label key={day} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" checked={form.days.includes(day)} onChange={() => toggleDay(day)} />
              {day}
            </label>
          ))}
        </div>
      </div>

      <div className="sm:col-span-2">
        <label className="label">Time slots (comma separated, e.g. 09:00 AM, 09:30 AM)</label>
        <textarea rows={2} className="input" value={form.slotsText} onChange={set('slotsText')} />
      </div>

      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add doctor'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | doctor object

  const load = () =>
    doctorApi
      .list()
      .then(setDoctors)
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Could not load doctors.'));
        setDoctors([]);
      });

  useEffect(() => {
    load();
  }, []);

  const toggleActive = async (doctor) => {
    try {
      await doctorApi.update(doctor._id, { isActive: !doctor.isActive });
      toast.success(doctor.isActive ? 'Doctor deactivated' : 'Doctor activated');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (doctor) => {
    if (!window.confirm(`Delete ${doctor.fullName}? This cannot be undone.`)) return;
    try {
      await doctorApi.remove(doctor._id);
      toast.success('Doctor deleted');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const onSaved = () => {
    setEditing(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-800">Doctors</h1>
        {!editing && (
          <button className="btn-primary" onClick={() => setEditing('new')}>Add doctor</button>
        )}
      </div>

      {editing && (
        <DoctorForm
          doctor={editing === 'new' ? null : editing}
          onSaved={onSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      {doctors === null ? (
        <SkeletonRows />
      ) : doctors.length === 0 ? (
        <EmptyState title="No doctors yet" message="Add a doctor to start accepting bookings." />
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="min-w-full text-sm">
            <thead className="border-b bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Fee</th>
                <th className="px-4 py-3">Login</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d._id} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{d.fullName}</div>
                    <div className="text-xs text-slate-500">{d.specialization}</div>
                  </td>
                  <td className="px-4 py-3">{d.department}</td>
                  <td className="px-4 py-3">{formatMoney(d.consultationFee)}</td>
                  <td className="px-4 py-3 text-slate-500">{d.userId?.email ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={d.isActive ? 'text-emerald-700' : 'text-slate-500'}>
                      {d.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button className="btn-secondary !px-3 !py-1 text-xs" onClick={() => setEditing(d)}>Edit</button>
                      <button className="btn-secondary !px-3 !py-1 text-xs" onClick={() => toggleActive(d)}>
                        {d.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button className="btn-danger !px-3 !py-1 text-xs" onClick={() => remove(d)}>Delete</button>
                    </div>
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
