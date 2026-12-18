import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import api, { extractErrorMessage } from '../../services/api'

export default function Register() {
  const { registerPatient, registerDoctor } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [roleTab, setRoleTab] = useState('patient')
  const [specs, setSpecs] = useState([])
  const [submitting, setSubmitting] = useState(false)

  const [patientForm, setPatientForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    gender: 'Male',
    blood_group: 'O+',
  })

  const [doctorForm, setDoctorForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    specialization_id: '',
    qualifications: '',
    experience_years: 3,
    consultation_fee: 600,
    clinic_name: '',
    city: 'Indore',
    bio: '',
  })

  useEffect(() => {
    api
      .get('/specializations')
      .then((res) => {
        setSpecs(res.data)
        if (res.data.length > 0) {
          setDoctorForm((prev) => ({ ...prev, specialization_id: String(res.data[0].id) }))
        }
      })
      .catch(() => {})
  }, [])

  const handlePatientSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await registerPatient(patientForm)
      showToast('Patient account created successfully!', 'success')
      navigate('/patient/dashboard')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDoctorSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await registerDoctor({
        ...doctorForm,
        specialization_id: Number(doctorForm.specialization_id),
        experience_years: Number(doctorForm.experience_years),
        consultation_fee: Number(doctorForm.consultation_fee),
      })
      showToast(
        'Doctor account registered! An administrator must approve your profile before public booking.',
        'info'
      )
      navigate('/doctor/dashboard')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <div className="card">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-navy-900">Create Your MediBook Account</h1>
          <p className="mt-1 text-sm text-slate-500">Choose whether you are registering as a Patient or Doctor</p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setRoleTab('patient')}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              roleTab === 'patient' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Patient Registration
          </button>
          <button
            type="button"
            onClick={() => setRoleTab('doctor')}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              roleTab === 'doctor' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Doctor Registration
          </button>
        </div>

        {roleTab === 'patient' ? (
          <form onSubmit={handlePatientSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
              <input
                type="text"
                required
                value={patientForm.full_name}
                onChange={(e) => setPatientForm({ ...patientForm, full_name: e.target.value })}
                className="input-field"
                placeholder="John Doe"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
                <input
                  type="email"
                  required
                  value={patientForm.email}
                  onChange={(e) => setPatientForm({ ...patientForm, email: e.target.value })}
                  className="input-field"
                  placeholder="patient@example.com"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Phone</label>
                <input
                  type="text"
                  value={patientForm.phone}
                  onChange={(e) => setPatientForm({ ...patientForm, phone: e.target.value })}
                  className="input-field"
                  placeholder="+91 9876543210"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Gender</label>
                <select
                  value={patientForm.gender}
                  onChange={(e) => setPatientForm({ ...patientForm, gender: e.target.value })}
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
                  value={patientForm.blood_group}
                  onChange={(e) => setPatientForm({ ...patientForm, blood_group: e.target.value })}
                  className="input-field"
                >
                  {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
                    <option key={bg}>{bg}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Password (min 6 characters)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={patientForm.password}
                onChange={(e) => setPatientForm({ ...patientForm, password: e.target.value })}
                className="input-field"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-teal w-full">
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Creating Account...' : 'Register as Patient'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleDoctorSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
                <input
                  type="text"
                  required
                  value={doctorForm.full_name}
                  onChange={(e) => setDoctorForm({ ...doctorForm, full_name: e.target.value })}
                  className="input-field"
                  placeholder="Dr. Aditi Sharma"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
                <input
                  type="email"
                  required
                  value={doctorForm.email}
                  onChange={(e) => setDoctorForm({ ...doctorForm, email: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Specialization</label>
                <select
                  required
                  value={doctorForm.specialization_id}
                  onChange={(e) =>
                    setDoctorForm({ ...doctorForm, specialization_id: e.target.value })
                  }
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
                  value={doctorForm.qualifications}
                  onChange={(e) => setDoctorForm({ ...doctorForm, qualifications: e.target.value })}
                  className="input-field"
                  placeholder="MBBS, MD"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Exp (Years)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={doctorForm.experience_years}
                  onChange={(e) =>
                    setDoctorForm({ ...doctorForm, experience_years: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Fee (INR)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={doctorForm.consultation_fee}
                  onChange={(e) =>
                    setDoctorForm({ ...doctorForm, consultation_fee: e.target.value })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">City</label>
                <input
                  type="text"
                  value={doctorForm.city}
                  onChange={(e) => setDoctorForm({ ...doctorForm, city: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Clinic Name</label>
              <input
                type="text"
                value={doctorForm.clinic_name}
                onChange={(e) => setDoctorForm({ ...doctorForm, clinic_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={doctorForm.password}
                onChange={(e) => setDoctorForm({ ...doctorForm, password: e.target.value })}
                className="input-field"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Submitting Application...' : 'Register as Doctor'}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-teal-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
