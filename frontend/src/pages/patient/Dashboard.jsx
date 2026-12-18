import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, CalendarClock, CheckCircle2, PlusCircle, XCircle } from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import Spinner from '../../components/common/Spinner'
import StatusBadge from '../../components/common/StatusBadge'
import { formatDateReadable, formatTimeShort } from '../../utils/formatters'

export default function PatientDashboard() {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/appointments/my')
      .then((res) => setAppointments(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const upcoming = appointments.filter((a) => ['Pending', 'Confirmed'].includes(a.status))
  const completed = appointments.filter((a) => a.status === 'Completed')
  const cancelled = appointments.filter((a) => ['Cancelled', 'Rejected'].includes(a.status))

  if (loading) return <Spinner label="Loading your dashboard..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-navy-900 to-teal-800 p-6 text-white shadow-sm">
        <div>
          <h2 className="text-2xl font-extrabold">Welcome back, {user?.full_name}</h2>
          <p className="mt-1 text-sm text-slate-200">
            Manage your upcoming consultations, prescriptions, and medical schedule.
          </p>
        </div>
        <Link to="/patient/book" className="btn-teal bg-white text-navy-900 hover:bg-slate-100">
          <PlusCircle className="h-4 w-4" />
          Book New Appointment
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <CalendarClock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Upcoming</p>
            <p className="text-2xl font-extrabold text-navy-900">{upcoming.length}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Completed</p>
            <p className="text-2xl font-extrabold text-navy-900">{completed.length}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <XCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Cancelled / Rejected</p>
            <p className="text-2xl font-extrabold text-navy-900">{cancelled.length}</p>
          </div>
        </div>
        <div className="card flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Bookings</p>
            <p className="text-2xl font-extrabold text-navy-900">{appointments.length}</p>
          </div>
        </div>
      </div>

      {/* Upcoming Appointments */}
      <div className="card">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-navy-900">Upcoming Appointments</h3>
          <Link to="/patient/appointments" className="text-xs font-semibold text-teal-700 hover:underline">
            View all →
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            You have no upcoming appointments. Book a consultation with an approved specialist.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {upcoming.slice(0, 5).map((appt) => (
              <div key={appt.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-bold text-navy-900">
                    {appt.doctor_name}{' '}
                    <span className="font-normal text-slate-500">({appt.doctor_specialization})</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {appt.appointment_code} • {formatDateReadable(appt.appointment_date)} at{' '}
                    {formatTimeShort(appt.start_time)}
                  </p>
                </div>
                <StatusBadge status={appt.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
