import { useEffect, useState } from 'react'
import api from '../../services/api'
import Spinner from '../../components/common/Spinner'

export default function AdminPatients() {
  const [patients, setPatients] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const loadPatients = () => {
    setLoading(true)
    api
      .get('/admin/patients', { params: search ? { search } : {} })
      .then((res) => setPatients(res.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadPatients()
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-extrabold text-navy-900">Registered Patients</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="input-field w-60"
          />
          <button onClick={loadPatients} className="btn-primary">
            Search
          </button>
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading patients..." />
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
