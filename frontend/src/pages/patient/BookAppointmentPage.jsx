import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { appointmentApi, doctorApi } from '../../api/services.js';
import { getErrorCode, getErrorMessage } from '../../lib/errors.js';
import { formatMoney, todayString } from '../../lib/format.js';
import SlotPicker from '../../components/SlotPicker.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { SkeletonRows } from '../../components/Skeleton.jsx';

export default function BookAppointmentPage() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState(null);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState(null);
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    doctorApi
      .list()
      .then(setDoctors)
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Could not load doctors.'));
        setDoctors([]);
      });
  }, []);

  const loadSlots = (id, day) => {
    setSlots(null);
    doctorApi
      .slots(id, day)
      .then((r) => setSlots(r.slots))
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Could not load time slots.'));
        setSlots([]);
      });
  };

  useEffect(() => {
    setTime('');
    if (doctorId && date) loadSlots(doctorId, date);
    else setSlots(null);
  }, [doctorId, date]);

  const selectedDoctor = doctors?.find((d) => d._id === doctorId);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!time) {
      toast.error('Please choose a time slot.');
      return;
    }
    setSubmitting(true);
    try {
      await appointmentApi.book({
        doctorId,
        appointmentDate: date,
        appointmentTime: time,
        reason: reason.trim() || 'General Consultation',
      });
      toast.success('Appointment requested. The doctor will confirm it shortly.');
      navigate('/patient/appointments', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      // Another patient may have just taken the slot. Refresh so the picker shows it as booked.
      if (['SLOT_ALREADY_BOOKED', 'PATIENT_DOUBLE_BOOKED'].includes(getErrorCode(err))) {
        setTime('');
        loadSlots(doctorId, date);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (doctors === null) return <SkeletonRows rows={4} />;

  if (doctors.length === 0) {
    return <EmptyState title="No doctors are available right now" message="Please check back later." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-800">Book an appointment</h1>
        <p className="text-sm text-slate-500">Choose a doctor, a date, and a free time slot.</p>
      </div>

      <section className="space-y-3">
        <h2 className="font-semibold text-slate-800">1. Choose a doctor</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {doctors.map((d) => (
            <button
              key={d._id}
              type="button"
              onClick={() => setDoctorId(d._id)}
              className={`card text-left transition ${
                doctorId === d._id ? 'border-brand-600 ring-2 ring-brand-500' : 'hover:border-brand-500'
              }`}
            >
              <p className="font-medium text-slate-800">{d.fullName}</p>
              <p className="text-sm text-slate-600">{d.department}</p>
              <p className="text-xs text-slate-500">{d.specialization}</p>
              <p className="mt-2 text-sm font-medium text-brand-700">{formatMoney(d.consultationFee)}</p>
            </button>
          ))}
        </div>
      </section>

      <form onSubmit={onSubmit} className="card space-y-5">
        <div>
          <label className="label" htmlFor="date">2. Choose a date</label>
          <input
            id="date"
            type="date"
            min={todayString()}
            className="input max-w-xs"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div>
          <span className="label">3. Choose a time</span>
          {!doctorId || !date ? (
            <p className="text-sm text-slate-500">Select a doctor and a date to see available times.</p>
          ) : slots === null ? (
            <SkeletonRows rows={2} />
          ) : (
            <SlotPicker slots={slots} selected={time} onSelect={setTime} />
          )}
        </div>

        <div>
          <label className="label" htmlFor="reason">4. Reason for visit (optional)</label>
          <textarea
            id="reason"
            rows={2}
            maxLength={200}
            className="input"
            placeholder="General consultation"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p className="text-sm text-slate-600">
            {selectedDoctor && date && time
              ? `${selectedDoctor.fullName} on ${date} at ${time}`
              : 'Pick a doctor, date, and time to continue.'}
          </p>
          <button type="submit" className="btn-primary" disabled={submitting || !time}>
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </div>
  );
}
