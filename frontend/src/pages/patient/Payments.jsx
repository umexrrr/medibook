import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import api, { extractErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import Spinner from '../../components/common/Spinner'
import StatusBadge from '../../components/common/StatusBadge'
import { formatCurrency } from '../../utils/formatters'

export default function PatientPayments() {
  const { showToast } = useToast()
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)

  const loadPayments = () => {
    setLoading(true)
    api
      .get('/payments/my')
      .then((res) => setPayments(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadPayments()
  }, [])

  const simulatePayment = async (appointmentId, outcome) => {
    try {
      await api.post(`/payments/appointment/${appointmentId}/demo-pay`, {
        outcome,
        payment_method: 'demo_card',
      })
      showToast(`Simulated payment ${outcome}.`, outcome === 'success' ? 'success' : 'error')
      loadPayments()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  if (loading) return <Spinner label="Loading payment history..." />

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-bold">Demo Payment Module Active</p>
          <p className="text-xs">
            All transactions shown here are simulated for academic demonstration. No real money is
            charged. The backend payment service is modular and ready for Razorpay integration.
          </p>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="mb-4 text-lg font-bold text-navy-900">Payment History</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-2.5 pr-4">Transaction Ref</th>
              <th className="py-2.5 pr-4">Appointment</th>
              <th className="py-2.5 pr-4">Amount</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5">Demo Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="py-3 pr-4 font-mono text-xs">{p.transaction_ref}</td>
                <td className="py-3 pr-4 font-semibold">{p.appointment_code || `#${p.appointment_id}`}</td>
                <td className="py-3 pr-4 font-bold">{formatCurrency(p.amount)}</td>
                <td className="py-3 pr-4">
                  <StatusBadge status={p.status} />
                </td>
                <td className="py-3">
                  {p.status !== 'Success' ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => simulatePayment(p.appointment_id, 'success')}
                        className="btn-teal px-2.5 py-1 text-xs"
                      >
                        Simulate Success
                      </button>
                      <button
                        onClick={() => simulatePayment(p.appointment_id, 'failure')}
                        className="btn-danger px-2.5 py-1 text-xs"
                      >
                        Simulate Failure
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Completed (Demo)</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
