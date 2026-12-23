import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { appointmentApi, consultationApi } from '../../api/services.js';
import { getErrorMessage } from '../../lib/errors.js';
import { formatDate } from '../../lib/format.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import { FullPageSpinner } from '../../components/Spinner.jsx';

const BLANK_RX = { medicine: '', dosage: '', frequency: '', duration: '' };

export default function ConsultationPage() {
  const { appointmentId } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [form, setForm] = useState({ notes: '', diagnosis: '', prescriptions: [] });
  const [markCompleted, setMarkCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([appointmentApi.get(appointmentId), consultationApi.get(appointmentId)])
      .then(([appt, consult]) => {
        setAppointment(appt);
        if (consult) {
          setForm({
            notes: consult.notes || '',
            diagnosis: consult.diagnosis || '',
            prescriptions: consult.prescriptions || [],
          });
        }
      })
      .catch((err) => setError(getErrorMessage(err, 'Could not load this appointment.')))
      .finally(() => setLoading(false));
  }, [appointmentId]);

  if (loading) return <FullPageSpinner />;

  if (error || !appointment) {
    return (
      <div className="card text-center">
        <p className="text-slate-700">{error || 'Appointment not found.'}</p>
        <Link to="/doctor" className="btn-secondary mt-4">Back to appointments</Link>
      </div>
    );
  }

  const editable = ['approved', 'completed'].includes(appointment.status);
  const patient = appointment.patientId;

  const updateRx = (index, field, value) =>
    setForm((f) => ({
      ...f,
      prescriptions: f.prescriptions.map((rx, i) => (i === index ? { ...rx, [field]: value } : rx)),
    }));

  const addRx = () => setForm((f) => ({ ...f, prescriptions: [...f.prescriptions, { ...BLANK_RX }] }));
  const removeRx = (index) =>
    setForm((f) => ({ ...f, prescriptions: f.prescriptions.filter((_, i) => i !== index) }));

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await consultationApi.save(appointmentId, {
        notes: form.notes,
        diagnosis: form.diagnosis,
        prescriptions: form.prescriptions.filter((rx) => rx.medicine.trim()),
        markCompleted,
      });
      toast.success(markCompleted ? 'Consultation saved and appointment completed' : 'Consultation saved');
      if (markCompleted) {
        window.location.assign('/doctor');
        return;
      }
      const refreshed = await appointmentApi.get(appointmentId);
      setAppointment(refreshed);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/doctor" className="text-sm text-brand-700 hover:underline">← Back to appointments</Link>
          <h1 className="mt-1 text-2xl font-semibold text-slate-800">Consultation</h1>
        </div>
        <StatusBadge status={appointment.status} />
      </div>

      <div className="card grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <p className="text-xs uppercase text-slate-500">Patient</p>
          <p className="font-medium text-slate-800">{patient?.fullName ?? 'Removed patient'}</p>
          <p className="text-sm text-slate-500">{patient?.phone || 'No phone on file'}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-slate-500">Appointment</p>
          <p className="font-medium text-slate-800">{formatDate(appointment.appointmentDate)}</p>
          <p className="text-sm text-slate-500">{appointment.appointmentTime}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-slate-500">Reason</p>
          <p className="text-slate-700">{appointment.reason}</p>
        </div>
      </div>

      {!editable && (
        <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
          Notes can be recorded only after the appointment is approved.
        </div>
      )}

      <form onSubmit={onSave} className="card space-y-5">
        <div>
          <label className="label">Clinical notes</label>
          <textarea
            rows={5}
            disabled={!editable}
            className="input"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </div>

        <div>
          <label className="label">Diagnosis</label>
          <input
            disabled={!editable}
            className="input"
            value={form.diagnosis}
            onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="label !mb-0">Prescription (demo)</span>
            {editable && (
              <button type="button" className="btn-secondary !px-3 !py-1 text-xs" onClick={addRx}>
                Add medicine
              </button>
            )}
          </div>
          {form.prescriptions.length === 0 ? (
            <p className="text-sm text-slate-500">No prescription items.</p>
          ) : (
            <div className="space-y-2">
              {form.prescriptions.map((rx, i) => (
                <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                  <input disabled={!editable} placeholder="Medicine" className="input" value={rx.medicine} onChange={(e) => updateRx(i, 'medicine', e.target.value)} />
                  <input disabled={!editable} placeholder="Dosage" className="input" value={rx.dosage} onChange={(e) => updateRx(i, 'dosage', e.target.value)} />
                  <input disabled={!editable} placeholder="Frequency" className="input" value={rx.frequency} onChange={(e) => updateRx(i, 'frequency', e.target.value)} />
                  <input disabled={!editable} placeholder="Duration" className="input" value={rx.duration} onChange={(e) => updateRx(i, 'duration', e.target.value)} />
                  {editable && (
                    <button type="button" className="btn-danger" onClick={() => removeRx(i)}>Remove</button>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-slate-500">
            Demo only. These prescriptions are sample data for evaluation and are not medical advice.
          </p>
        </div>

        {editable && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
            {appointment.status === 'approved' && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={markCompleted} onChange={(e) => setMarkCompleted(e.target.checked)} />
                Save and mark appointment as completed
              </label>
            )}
            <button type="submit" className="btn-primary ml-auto" disabled={saving}>
              {saving ? 'Saving…' : 'Save consultation'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
