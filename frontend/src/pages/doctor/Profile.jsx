import { useEffect, useState } from 'react'
import api, { extractErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import Spinner from '../../components/common/Spinner'

export default function DoctorProfile() {
  const { showToast } = useToast()
  const [form, setForm] = useState(null)
  const [specs, setSpecs] = useState([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api.get('/doctors/me/profile'), api.get('/specializations')]).then(
      ([dRes, sRes]) => {
        setForm(dRes.data)
        setSpecs(sRes.data)
      }
    )
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await api.put('/doctors/me/profile', {
        full_name: form.full_name,
        phone: form.phone,
        specialization_id: Number(form.specialization_id),
        qualifications: form.qualifications,
        experience_years: Number(form.experience_years),
        consultation_fee: Number(form.consultation_fee),
        clinic_name: form.clinic_name,
        clinic_address: form.clinic_address,
        city: form.city,
        bio: form.bio,
      })
      setForm(res.data)
      showToast('Doctor profile updated.', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!form) return <Spinner label="Loading doctor profile..." />

  return (
    <form onSubmit={handleSubmit} className="card max-w-2xl space-y-4">
      <h2 className="text-xl font-extrabold text-navy-900">Doctor Profile Settings</h2>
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
          <label className="mb-1 block text-xs font-semibold text-slate-600">Specialization</label>
          <select
            value={form.specialization_id}
            onChange={(e) => setForm({ ...form, specialization_id: e.target.value })}
            className="input-field"
          >
            {specs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Qualifications</label>
          <input
            type="text"
            required
            value={form.qualifications || ''}
            onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Consultation Fee (INR)
          </label>
          <input
            type="number"
            min={0}
            required
            value={form.consultation_fee}
            onChange={(e) => setForm({ ...form, consultation_fee: e.target.value })}
            className="input-field"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Clinic Name</label>
          <input
            type="text"
            value={form.clinic_name || ''}
            onChange={(e) => setForm({ ...form, clinic_name: e.target.value })}
            className="input-field"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">City</label>
          <input
            type="text"
            value={form.city || ''}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="input-field"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-slate-600">Biography</label>
        <textarea
          rows={3}
          value={form.bio || ''}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          className="input-field"
        />
      </div>

      <button type="submit" disabled={saving} className="btn-teal">
        {saving ? 'Saving...' : 'Save Profile'}
      </button>
    </form>
  )
}
