import { useEffect, useState } from 'react'
import api from '../../services/api'
import Spinner from '../../components/common/Spinner'
import EmptyState from '../../components/common/EmptyState'

export default function DoctorPatients() {
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/doctors/me/patients')
      .then((res) => setPatients(res.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner label="Loading your patients..." />

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-extrabold text-navy-900">My Booked Patients</h2>
      <p className="text-sm text-slate-500">
        Only patients with appointments booked under your profile are visible here.
      </p>

      {patients.length === 0 ? (
        <EmptyState title="No patients yet" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Phone</th>
                <th className="py-2.5 pr-4">Gender</th>
                <th className="py-2.5">Blood Group</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {patients.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4 font-bold text-navy-900">{p.full_name}</td>
                  <td className="py-3 pr-4 text-slate-600">{p.email}</td>
                  <td className="py-3 pr-4 text-slate-600">{p.phone || '—'}</td>
                  <td className="py-3 pr-4">{p.gender || '—'}</td>
                  <td className="py-3">{p.blood_group || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
