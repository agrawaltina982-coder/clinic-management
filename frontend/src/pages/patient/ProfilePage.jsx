import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { patientApi } from '../../api/services.js';
import { getErrorMessage } from '../../lib/errors.js';
import { SkeletonRows } from '../../components/Skeleton.jsx';

export default function ProfilePage() {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    patientApi
      .me()
      .then((p) =>
        setForm({
          fullName: p.fullName || '',
          phone: p.phone || '',
          address: p.address || '',
          dateOfBirth: p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '',
          gender: p.gender || '',
        })
      )
      .catch((err) => {
        toast.error(getErrorMessage(err, 'Could not load your profile.'));
        setForm({ fullName: '', phone: '', address: '', dateOfBirth: '', gender: '' });
      });
  }, []);

  if (!form) return <SkeletonRows rows={4} />;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    // Empty enum and date fields are omitted; the server rejects empty strings for them.
    const payload = {
      fullName: form.fullName,
      phone: form.phone,
      address: form.address,
      ...(form.dateOfBirth && { dateOfBirth: form.dateOfBirth }),
      ...(form.gender && { gender: form.gender }),
    };
    setSaving(true);
    try {
      await patientApi.updateMe(payload);
      toast.success('Profile saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold text-slate-800">My profile</h1>
      <form onSubmit={onSubmit} className="card grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">Full name</label>
          <input required minLength={2} className="input" value={form.fullName} onChange={set('fullName')} />
        </div>
        <div>
          <label className="label">Phone</label>
          <input required minLength={7} className="input" value={form.phone} onChange={set('phone')} />
        </div>
        <div>
          <label className="label">Date of birth</label>
          <input type="date" className="input" value={form.dateOfBirth} onChange={set('dateOfBirth')} />
        </div>
        <div>
          <label className="label">Gender</label>
          <select className="input" value={form.gender} onChange={set('gender')}>
            <option value="">Not specified</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label">Address</label>
          <input className="input" value={form.address} onChange={set('address')} />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
