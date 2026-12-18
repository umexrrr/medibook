import { useEffect, useState } from 'react'
import api, { extractErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import Spinner from '../../components/common/Spinner'
import StatusBadge from '../../components/common/StatusBadge'
import { formatCurrency } from '../../utils/formatters'

export default function AdminDoctors() {
  const { showToast } = useToast()
  const [doctors, setDoctors] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)

  const loadDoctors = () => {
    setLoading(true)
    api
      .get('/admin/doctors', { params: statusFilter ? { approval_status: statusFilter } : {} })
      .then((res) => setDoctors(res.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadDoctors()
  }, [statusFilter])

  const handleApprove = async (id) => {
    try {
      await api.post(`/admin/doctors/${id}/approve`)
      showToast('Doctor approved!', 'success')
      loadDoctors()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleReject = async (id) => {
    try {
      await api.post(`/admin/doctors/${id}/reject`)
      showToast('Doctor rejected.', 'info')
      loadDoctors()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const toggleActive = async (userId) => {
    try {
      await api.post(`/admin/users/${userId}/toggle-active`)
      showToast('Account status updated.', 'success')
      loadDoctors()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-extrabold text-navy-900">Doctor Management</h2>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-48"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {loading ? (
        <Spinner label="Loading doctors..." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 pr-4">Doctor</th>
                <th className="py-2.5 pr-4">Specialization</th>
                <th className="py-2.5 pr-4">Fee</th>
                <th className="py-2.5 pr-4">Approval</th>
                <th className="py-2.5 pr-4">Active</th>
                <th className="py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {doctors.map((d) => (
                <tr key={d.id}>
                  <td className="py-3 pr-4">
                    <p className="font-bold text-navy-900">{d.full_name}</p>
                    <p className="text-xs text-slate-500">{d.email}</p>
                  </td>
                  <td className="py-3 pr-4">{d.specialization_name}</td>
                  <td className="py-3 pr-4 font-semibold">{formatCurrency(d.consultation_fee)}</td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={d.approval_status} />
                  </td>
                  <td className="py-3 pr-4">
                    <span className={d.is_active ? 'text-teal-700 font-semibold' : 'text-rose-600 font-semibold'}>
                      {d.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      {d.approval_status !== 'approved' && (
                        <button
                          onClick={() => handleApprove(d.id)}
                          className="btn-teal px-2.5 py-1 text-xs"
                        >
                          Approve
                        </button>
                      )}
                      {d.approval_status === 'pending' && (
                        <button
                          onClick={() => handleReject(d.id)}
                          className="btn-danger px-2.5 py-1 text-xs"
                        >
                          Reject
                        </button>
                      )}
                      <button
                        onClick={() => toggleActive(d.user_id)}
                        className="btn-secondary px-2.5 py-1 text-xs"
                      >
                        {d.is_active ? 'Suspend' : 'Activate'}
                      </button>
                    </div>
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
