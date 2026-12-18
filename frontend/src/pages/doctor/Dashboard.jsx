import { useEffect, useState } from 'react'
import { AlertCircle, CalendarCheck, CheckCircle2, Clock } from 'lucide-react'
import api, { extractErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import Spinner from '../../components/common/Spinner'
import StatusBadge from '../../components/common/StatusBadge'
import { formatDateReadable, formatTimeShort } from '../../utils/formatters'

export default function DoctorDashboard() {
  const { showToast } = useToast()
  const [profile, setProfile] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)

  const loadData = () => {
    Promise.all([api.get('/doctors/me/profile'), api.get('/appointments/my')])
      .then(([pRes, aRes]) => {
        setProfile(pRes.data)
        setAppointments(aRes.data)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  const quickAction = async (id, action) => {
    try {
      await api.post(`/appointments/${id}/${action}`)
      showToast(`Appointment ${action}ed.`, 'success')
      loadData()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  if (loading) return <Spinner label="Loading doctor dashboard..." />

  const pending = appointments.filter((a) => a.status === 'Pending')
  const confirmed = appointments.filter((a) => a.status === 'Confirmed')
  const completed = appointments.filter((a) => a.status === 'Completed')

  return (
    <div className="space-y-6">
      {profile?.approval_status !== 'approved' && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Account Status: {profile?.approval_status?.toUpperCase()}</p>
            <p className="text-xs">
              Your profile must be approved by an administrator before patients can discover and book
              you publicly.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Pending Requests</p>
            <p className="text-2xl font-extrabold text-navy-900">{pending.length}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Confirmed Upcoming</p>
            <p className="text-2xl font-extrabold text-navy-900">{confirmed.length}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Completed</p>
            <p className="text-2xl font-extrabold text-navy-900">{completed.length}</p>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="text-lg font-bold text-navy-900">Pending Appointment Requests</h3>
        {pending.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No pending requests right now.</p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {pending.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-teal-700">
                      {a.appointment_code}
                    </span>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="mt-1 text-sm font-bold text-navy-900">{a.patient_name}</p>
                  <p className="text-xs text-slate-500">
                    {formatDateReadable(a.appointment_date)} • {formatTimeShort(a.start_time)}
                    {a.reason_for_visit ? ` • "${a.reason_for_visit}"` : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => quickAction(a.id, 'confirm')}
                    className="btn-teal px-3 py-1.5 text-xs"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => quickAction(a.id, 'reject')}
                    className="btn-danger px-3 py-1.5 text-xs"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
