import { useEffect, useState } from 'react'
import { FilePlus2, StickyNote } from 'lucide-react'
import api, { extractErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import Spinner from '../../components/common/Spinner'
import EmptyState from '../../components/common/EmptyState'
import StatusBadge from '../../components/common/StatusBadge'
import { formatDateReadable, formatTimeShort } from '../../utils/formatters'

export default function DoctorAppointments() {
  const { showToast } = useToast()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')

  const [notesTarget, setNotesTarget] = useState(null)
  const [notesText, setNotesText] = useState('')

  const [rxTarget, setRxTarget] = useState(null)
  const [rxForm, setRxForm] = useState({
    diagnosis: '',
    instructions: '',
    medName: '',
    medDosage: '',
    medFreq: '',
    medDuration: '',
  })

  const fetchAppointments = () => {
    setLoading(true)
    api
      .get('/appointments/my', { params: statusFilter ? { status: statusFilter } : {} })
      .then((res) => setAppointments(res.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchAppointments()
  }, [statusFilter])

  const transition = async (id, action) => {
    try {
      await api.post(`/appointments/${id}/${action}`)
      showToast(`Appointment updated (${action}).`, 'success')
      fetchAppointments()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const saveNotes = async (e) => {
    e.preventDefault()
    if (!notesTarget) return
    try {
      await api.put(`/appointments/${notesTarget.id}/notes`, {
        consultation_notes: notesText,
      })
      showToast('Consultation notes saved.', 'success')
      setNotesTarget(null)
      fetchAppointments()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const savePrescription = async (e) => {
    e.preventDefault()
    if (!rxTarget) return
    try {
      const meds = rxForm.medName
        ? [
            {
              name: rxForm.medName,
              dosage: rxForm.medDosage || '1 tab',
              frequency: rxForm.medFreq || 'Twice daily',
              duration: rxForm.medDuration || '5 days',
            },
          ]
        : []
      await api.put(`/appointments/${rxTarget.id}/prescription`, {
        diagnosis: rxForm.diagnosis,
        instructions: rxForm.instructions,
        medications: meds,
      })
      showToast('Prescription saved.', 'success')
      setRxTarget(null)
      fetchAppointments()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-extrabold text-navy-900">Manage Appointments</h2>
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
        <EmptyState title="No appointments found" />
      ) : (
        <div className="space-y-4">
          {appointments.map((a) => (
            <div key={a.id} className="card flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-teal-700">
                    {a.appointment_code}
                  </span>
                  <StatusBadge status={a.status} />
                </div>
                <h3 className="text-base font-bold text-navy-900">
                  {a.patient_name}{' '}
                  <span className="text-xs font-normal text-slate-500">({a.patient_email})</span>
                </h3>
                <p className="text-sm text-slate-600">
                  {formatDateReadable(a.appointment_date)} • {formatTimeShort(a.start_time)} –{' '}
                  {formatTimeShort(a.end_time)}
                </p>
                {a.reason_for_visit && (
                  <p className="text-xs text-slate-500">Reason: {a.reason_for_visit}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {a.status === 'Pending' && (
                  <>
                    <button
                      onClick={() => transition(a.id, 'confirm')}
                      className="btn-teal px-3 py-1.5 text-xs"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => transition(a.id, 'reject')}
                      className="btn-danger px-3 py-1.5 text-xs"
                    >
                      Reject
                    </button>
                  </>
                )}

                {['Confirmed', 'Pending'].includes(a.status) && (
                  <>
                    <button
                      onClick={() => transition(a.id, 'complete')}
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      Mark Completed
                    </button>
                    <button
                      onClick={() => transition(a.id, 'cancel')}
                      className="btn-secondary px-3 py-1.5 text-xs text-rose-600"
                    >
                      Cancel
                    </button>
                  </>
                )}

                <button
                  onClick={() => {
                    setNotesTarget(a)
                    setNotesText(a.consultation_notes || '')
                  }}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <StickyNote className="h-3.5 w-3.5" />
                  Notes
                </button>
                <button
                  onClick={() => {
                    setRxTarget(a)
                    setRxForm({
                      diagnosis: '',
                      instructions: '',
                      medName: '',
                      medDosage: '',
                      medFreq: '',
                      medDuration: '',
                    })
                  }}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Prescription
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {notesTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={saveNotes} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-navy-900">
              Consultation Notes ({notesTarget.appointment_code})
            </h3>
            <textarea
              rows={4}
              required
              value={notesText}
              onChange={(e) => setNotesText(e.target.value)}
              className="input-field mt-4"
              placeholder="Enter clinical observations..."
            />
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setNotesTarget(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-teal">
                Save Notes
              </button>
            </div>
          </form>
        </div>
      )}

      {rxTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={savePrescription}
            className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-navy-900">
              Prescription ({rxTarget.appointment_code})
            </h3>
            <input
              type="text"
              required
              value={rxForm.diagnosis}
              onChange={(e) => setRxForm({ ...rxForm, diagnosis: e.target.value })}
              placeholder="Diagnosis"
              className="input-field"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={rxForm.medName}
                onChange={(e) => setRxForm({ ...rxForm, medName: e.target.value })}
                placeholder="Medication Name"
                className="input-field"
              />
              <input
                type="text"
                value={rxForm.medDosage}
                onChange={(e) => setRxForm({ ...rxForm, medDosage: e.target.value })}
                placeholder="Dosage (e.g. 500mg)"
                className="input-field"
              />
              <input
                type="text"
                value={rxForm.medFreq}
                onChange={(e) => setRxForm({ ...rxForm, medFreq: e.target.value })}
                placeholder="Frequency (e.g. 1-0-1)"
                className="input-field"
              />
              <input
                type="text"
                value={rxForm.medDuration}
                onChange={(e) => setRxForm({ ...rxForm, medDuration: e.target.value })}
                placeholder="Duration (e.g. 5 days)"
                className="input-field"
              />
            </div>
            <textarea
              rows={2}
              value={rxForm.instructions}
              onChange={(e) => setRxForm({ ...rxForm, instructions: e.target.value })}
              placeholder="Instructions for patient"
              className="input-field"
            />
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setRxTarget(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-teal">
                Save Prescription
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
