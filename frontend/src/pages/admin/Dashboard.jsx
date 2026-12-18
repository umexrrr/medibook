import { useEffect, useState } from 'react'
import { CalendarCheck, CheckCircle2, Clock, Stethoscope, Users, XCircle } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import api from '../../services/api'
import Spinner from '../../components/common/Spinner'

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/reports/analytics')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner label="Loading platform analytics..." />
  if (!data) return null

  const cards = [
    { label: 'Total Patients', val: data.total_patients, icon: Users, color: 'bg-teal-50 text-teal-700' },
    { label: 'Total Doctors', val: data.total_doctors, icon: Stethoscope, color: 'bg-navy-50 text-navy-700' },
    { label: 'Pending Approvals', val: data.pending_doctor_approvals, icon: Clock, color: 'bg-amber-50 text-amber-700' },
    { label: 'Total Appointments', val: data.total_appointments, icon: CalendarCheck, color: 'bg-slate-100 text-slate-700' },
    { label: 'Completed', val: data.completed_appointments, icon: CheckCircle2, color: 'bg-teal-50 text-teal-700' },
    { label: 'Cancelled', val: data.cancelled_appointments, icon: XCircle, color: 'bg-rose-50 text-rose-700' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-navy-900">Platform Analytics Overview</h2>
        <p className="text-sm text-slate-500">
          Real-time metrics computed directly from PostgreSQL/SQLite records. Today&apos;s
          appointments: <span className="font-bold text-navy-900">{data.todays_appointments}</span>
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon
          return (
            <div key={c.label} className="card flex items-center gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${c.color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">{c.label}</p>
                <p className="text-2xl font-extrabold text-navy-900">{c.val}</p>
              </div>
            </div>
          )
        })}
      </div>

      <div className="card">
        <h3 className="mb-4 text-lg font-bold text-navy-900">Monthly Appointment Trends</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.monthly_trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="total" name="Total" fill="#102a43" radius={[6, 6, 0, 0]} />
              <Bar dataKey="completed" name="Completed" fill="#199473" radius={[6, 6, 0, 0]} />
              <Bar dataKey="cancelled" name="Cancelled" fill="#e11d48" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
