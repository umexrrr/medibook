import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import api from '../../services/api'
import Spinner from '../../components/common/Spinner'
import { formatCurrency } from '../../utils/formatters'

export default function AdminReports() {
  const [doctorStats, setDoctorStats] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/reports/doctors')
      .then((res) => setDoctorStats(res.data))
      .finally(() => setLoading(false))
  }, [])

  const downloadCsv = async () => {
    const res = await api.get('/reports/export/appointments.csv', { responseType: 'blob' })
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a')
    a.href = url
    a.download = 'medibook_appointments_report.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <Spinner label="Generating doctor statistics..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-900">Reports & CSV Export</h2>
          <p className="text-sm text-slate-500">Doctor-wise appointment performance and demo revenue.</p>
        </div>
        <button onClick={downloadCsv} className="btn-teal">
          <Download className="h-4 w-4" />
          Export Appointments CSV
        </button>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2.5 pr-4">Doctor</th>
              <th className="py-2.5 pr-4">Specialization</th>
              <th className="py-2.5 pr-4">Total</th>
              <th className="py-2.5 pr-4">Completed</th>
              <th className="py-2.5 pr-4">Cancelled</th>
              <th className="py-2.5">Demo Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {doctorStats.map((d) => (
              <tr key={d.doctor_id}>
                <td className="py-3 pr-4 font-bold text-navy-900">{d.doctor_name}</td>
                <td className="py-3 pr-4">{d.specialization_name}</td>
                <td className="py-3 pr-4 font-semibold">{d.total_appointments}</td>
                <td className="py-3 pr-4 text-teal-700 font-semibold">{d.completed_appointments}</td>
                <td className="py-3 pr-4 text-rose-600 font-semibold">{d.cancelled_appointments}</td>
                <td className="py-3 font-bold">{formatCurrency(d.revenue_demo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
