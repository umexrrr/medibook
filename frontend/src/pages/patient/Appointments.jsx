import { useEffect, useState } from 'react'
import { Download, FileText, RefreshCw, Star, XCircle } from 'lucide-react'
import api, { extractErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import Spinner from '../../components/common/Spinner'
import EmptyState from '../../components/common/EmptyState'
import StatusBadge from '../../components/common/StatusBadge'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import { formatCurrency, formatDateReadable, formatTimeShort } from '../../utils/formatters'

export default function PatientAppointments() {
  const { showToast } = useToast()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')

  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  const [reschedTarget, setReschedTarget] = useState(null)
  const [reschedDate, setReschedDate] = useState('')
  const [reschedSlots, setReschedSlots] = useState([])
  const [reschedSlot, setReschedSlot] = useState('')

  const [rxModal, setRxModal] = useState(null)
  const [reviewTarget, setReviewTarget] = useState(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')

  const fetchAppointments = () => {
    setLoading(true)
    api
      .get('/appointments/my', { params: statusFilter ? { status: statusFilter } : {} })
      .then((res) => setAppointments(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchAppointments()
  }, [statusFilter])

  useEffect(() => {
    if (!reschedTarget || !reschedDate) return
    setReschedSlot('')
    api
      .get(`/availability/doctor/${reschedTarget.doctor_id}/slots`, {
        params: { date: reschedDate },
      })
      .then((res) => setReschedSlots(res.data))
      .catch(() => setReschedSlots([]))
  }, [reschedTarget, reschedDate])

  const handleCancel = async () => {
    if (!cancelTarget) return
    setActionLoading(true)
    try {
      await api.post(`/appointments/${cancelTarget.id}/cancel`, {
        cancellation_reason: cancelReason || 'Cancelled by patient',
      })
      showToast('Appointment cancelled.', 'success')
      setCancelTarget(null)
      setCancelReason('')
      fetchAppointments()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleReschedule = async (e) => {
    e.preventDefault()
    if (!reschedTarget || !reschedSlot) return
    setActionLoading(true)
    try {
      await api.post(`/appointments/${reschedTarget.id}/reschedule`, {
        appointment_date: reschedDate,
        start_time: `${reschedSlot}:00`,
      })
      showToast('Appointment rescheduled successfully!', 'success')
      setReschedTarget(null)
      fetchAppointments()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDemoPay = async (apptId, outcome) => {
    try {
      await api.post(`/payments/appointment/${apptId}/demo-pay`, {
        outcome,
        payment_method: 'demo_upi',
      })
      showToast(
        outcome === 'success' ? 'Demo payment marked Success.' : 'Demo payment marked Failed.',
        outcome === 'success' ? 'success' : 'error'
      )
      fetchAppointments()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const downloadConfirmation = (appt) => {
    const content = [
      'MEDIBOOK APPOINTMENT CONFIRMATION',
      '=================================',
      `Appointment Code : ${appt.appointment_code}`,
      `Status           : ${appt.status}`,
      `Patient          : ${appt.patient_name} (${appt.patient_email})`,
      `Doctor           : ${appt.doctor_name} (${appt.doctor_specialization})`,
      `Clinic           : ${appt.doctor_clinic_name || 'MediBook Clinic'}`,
      `Date             : ${appt.appointment_date}`,
      `Time             : ${formatTimeShort(appt.start_time)} - ${formatTimeShort(appt.end_time)}`,
      `Fee              : ${formatCurrency(appt.consultation_fee)} (Payment: ${appt.payment_status || 'Pending'})`,
      '=================================',
    ].join('\n')
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${appt.appointment_code}_confirmation.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const openPrescription = async (apptId) => {
    try {
      const res = await api.get(`/appointments/${apptId}/prescription`)
      setRxModal(res.data)
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const submitReview = async (e) => {
    e.preventDefault()
    if (!reviewTarget) return
    try {
      await api.post('/reviews', {
        appointment_id: reviewTarget.id,
        rating: Number(rating),
        comment,
      })
      showToast('Thank you for your review!', 'success')
      setReviewTarget(null)
      setComment('')
      fetchAppointments()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-900">My Appointments</h2>
          <p className="text-sm text-slate-500">View, reschedule, cancel, or download confirmations.</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-48"
        >
          <option value="">All Statuses</option>
          {['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner label="Loading appointments..." />
      ) : appointments.length === 0 ? (
        <EmptyState
          title="No appointments found"
          description="You don't have any appointments matching this filter."
        />
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => (
            <div key={appt.id} className="card flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-teal-700">
                    {appt.appointment_code}
                  </span>
                  <StatusBadge status={appt.status} />
                  {appt.payment_status && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      Demo Pay: {appt.payment_status}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-navy-900">
                  {appt.doctor_name}{' '}
                  <span className="text-sm font-medium text-slate-500">
                    • {appt.doctor_specialization}
                  </span>
                </h3>
                <p className="text-sm text-slate-600">
                  {formatDateReadable(appt.appointment_date)} • {formatTimeShort(appt.start_time)} –{' '}
                  {formatTimeShort(appt.end_time)} • Fee: {formatCurrency(appt.consultation_fee)}
                </p>
                {appt.consultation_notes && (
                  <p className="mt-1 rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
                    <span className="font-semibold">Doctor Notes:</span> {appt.consultation_notes}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadConfirmation(appt)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Slip
                </button>

                {appt.has_prescription && (
                  <button
                    type="button"
                    onClick={() => openPrescription(appt.id)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Prescription
                  </button>
                )}

                {['Pending', 'Confirmed'].includes(appt.status) && appt.payment_status !== 'Success' && (
                  <button
                    type="button"
                    onClick={() => handleDemoPay(appt.id, 'success')}
                    className="btn-teal px-3 py-1.5 text-xs"
                  >
                    Demo Pay ({formatCurrency(appt.consultation_fee)})
                  </button>
                )}

                {['Pending', 'Confirmed'].includes(appt.status) && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setReschedTarget(appt)
                        setReschedDate(appt.appointment_date)
                      }}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => setCancelTarget(appt)}
                      className="btn-danger px-3 py-1.5 text-xs"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  </>
                )}

                {appt.status === 'Completed' && !appt.has_review && (
                  <button
                    type="button"
                    onClick={() => setReviewTarget(appt)}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    <Star className="h-3.5 w-3.5" />
                    Leave Review
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel Dialog */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Appointment"
        message={`Are you sure you want to cancel ${cancelTarget?.appointment_code}?`}
        confirmLabel="Yes, Cancel"
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
        loading={actionLoading}
      >
        <input
          type="text"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Optional cancellation reason"
          className="input-field"
        />
      </ConfirmDialog>

      {/* Reschedule Modal */}
      {reschedTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleReschedule} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-navy-900">
              Reschedule {reschedTarget.appointment_code}
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">New Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={reschedDate}
                  onChange={(e) => setReschedDate(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {reschedSlots.map((s) => (
                  <button
                    key={s.start_time}
                    type="button"
                    disabled={!s.is_available}
                    onClick={() => setReschedSlot(s.start_time)}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-semibold ${
                      !s.is_available
                        ? 'bg-slate-100 text-slate-400 line-through'
                        : reschedSlot === s.start_time
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 text-navy-900'
                    }`}
                  >
                    {formatTimeShort(s.start_time)}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReschedTarget(null)}
                className="btn-secondary"
              >
                Close
              </button>
              <button type="submit" disabled={!reschedSlot || actionLoading} className="btn-teal">
                Save New Slot
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Prescription Modal */}
      {rxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-navy-900">Digital Prescription</h3>
            <p className="mt-2 text-sm">
              <span className="font-semibold">Diagnosis:</span> {rxModal.diagnosis}
            </p>
            <div className="mt-3 space-y-2">
              {rxModal.medications.map((m, idx) => (
                <div key={idx} className="rounded-xl bg-slate-50 p-2.5 text-xs">
                  <p className="font-bold text-navy-900">{m.name}</p>
                  <p className="text-slate-600">
                    {m.dosage} • {m.frequency} • {m.duration}
                  </p>
                </div>
              ))}
            </div>
            {rxModal.instructions && (
              <p className="mt-3 text-xs text-slate-600">
                <span className="font-semibold">Instructions:</span> {rxModal.instructions}
              </p>
            )}
            <button onClick={() => setRxModal(null)} className="btn-primary mt-5 w-full">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={submitReview} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-navy-900">
              Review {reviewTarget.doctor_name}
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Rating (1–5)</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="input-field"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Comment</label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="input-field"
                  placeholder="Share your consultation experience..."
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" className="btn-teal">
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
