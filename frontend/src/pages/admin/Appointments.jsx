import { useEffect, useState } from 'react'
import api from '../../services/api'
import Spinner from '../../components/common/Spinner'
import StatusBadge from '../../components/common/StatusBadge'
import { formatDateReadable, formatTimeShort } from '../../utils/formatters'

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState([])
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    const params = {}
    if (status) params.status = status
    if (search.trim()) params.search = search.trim()
    api
      .get('/admin/appointments', { params })
      .then((res) => setAppointments(res.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [status])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-extrabold text-navy-900">All Appointments</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search appointment code..."
            className="input-field w-52"
          />
          <button onClick={load} className="btn-primary">
            Search
          </button>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input-field w-40"
          >
            <option value="">All Statuses</option>
            {['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading appointments..." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Code</th>
                <th className="py-2.5 pr-4">Patient</th>
                <th className="py-2.5 pr-4">Doctor</th>
                <th className="py-2.5 pr-4">Date & Time</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 pr-4 font-mono text-xs font-bold text-teal-700">
                    {a.appointment_code}
                  </td>
                  <td className="py-3 pr-4 font-semibold">{a.patient_name}</td>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-navy-900">{a.doctor_name}</p>
                    <p className="text-xs text-slate-500">{a.doctor_specialization}</p>
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {formatDateReadable(a.appointment_date)} • {formatTimeShort(a.start_time)}
                  </td>
                  <td className="py-3">
                    <StatusBadge status={a.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
