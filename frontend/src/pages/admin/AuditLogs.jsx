import { useEffect, useState } from 'react'
import api from '../../services/api'
import Spinner from '../../components/common/Spinner'

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/admin/audit-logs')
      .then((res) => setLogs(res.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner label="Loading audit logs..." />

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-navy-900">Security & Admin Audit Logs</h2>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2.5 pr-4">Timestamp</th>
              <th className="py-2.5 pr-4">Actor</th>
              <th className="py-2.5 pr-4">Action</th>
              <th className="py-2.5 pr-4">Target</th>
              <th className="py-2.5">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="py-2.5 pr-4 text-xs text-slate-500">
                  {new Date(l.created_at).toLocaleString()}
                </td>
                <td className="py-2.5 pr-4 font-semibold">{l.actor_name}</td>
                <td className="py-2.5 pr-4 font-mono text-xs font-bold text-navy-800">{l.action}</td>
                <td className="py-2.5 pr-4 text-xs">
                  {l.target_type} #{l.target_id}
                </td>
                <td className="py-2.5 text-xs text-slate-600">{l.details || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
