import { useEffect, useState } from 'react'
import api, { extractErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import Spinner from '../../components/common/Spinner'

export default function PatientProfile() {
  const { showToast } = useToast()
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/patients/me/profile').then((res) => setForm(res.data))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await api.put('/patients/me/profile', {
        full_name: form.full_name,
        phone: form.phone,
        date_of_birth: form.date_of_birth || null,
        gender: form.gender,
        blood_group: form.blood_group,
        address: form.address,
        emergency_contact: form.emergency_contact,
        medical_history_summary: form.medical_history_summary,
      })
      setForm(res.data)
      showToast('Profile updated successfully.', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!form) return <Spinner label="Loading profile..." />

  return (
    <form onSubmit={handleSubmit} className="card max-w-2xl space-y-4">
      <h2 className="text-xl font-extrabold text-navy-900">My Patient Profile</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
          <input
            type="text"
            required
            value={form.full_name || ''}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Phone</label>
          <input
            type="text"
            value={form.phone || ''}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Gender</label>
          <select
            value={form.gender || 'Male'}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
            className="input-field"
          >
            <option>Male</option>
            <option>Female</option>
            <option>Other</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Blood Group</label>
          <select
            value={form.blood_group || 'O+'}
            onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
            className="input-field"
          >
            {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
              <option key={bg}>{bg}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-600">Address</label>
        <input
          type="text"
          value={form.address || ''}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="input-field"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-600">Emergency Contact</label>
        <input
          type="text"
          value={form.emergency_contact || ''}
          onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })}
          className="input-field"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-600">
          Medical History / Allergies Summary
        </label>
        <textarea
          rows={3}
          value={form.medical_history_summary || ''}
          onChange={(e) => setForm({ ...form, medical_history_summary: e.target.value })}
          className="input-field"
        />
      </div>

      <button type="submit" disabled={saving} className="btn-teal">
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  )
}
