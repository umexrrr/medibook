import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, Search } from 'lucide-react'
import api, { extractErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import Spinner from '../../components/common/Spinner'
import { formatCurrency, formatTimeShort } from '../../utils/formatters'

export default function BookAppointment() {
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [doctors, setDoctors] = useState([])
  const [specs, setSpecs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [specId, setSpecId] = useState('')

  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [selectedDate, setSelectedDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  )
  const [slots, setSlots] = useState([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState('')
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    Promise.all([api.get('/doctors'), api.get('/specializations')])
      .then(([dRes, sRes]) => {
        setDoctors(dRes.data)
        setSpecs(sRes.data)
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedDoctor || !selectedDate) return
    setSlotsLoading(true)
    setSelectedSlot('')
    api
      .get(`/availability/doctor/${selectedDoctor.id}/slots`, { params: { date: selectedDate } })
      .then((res) => setSlots(res.data))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false))
  }, [selectedDoctor, selectedDate])

  const filteredDoctors = doctors.filter((d) => {
    const matchesSearch =
      !search.trim() ||
      d.full_name.toLowerCase().includes(search.toLowerCase()) ||
      d.specialization_name.toLowerCase().includes(search.toLowerCase())
    const matchesSpec = !specId || String(d.specialization_id) === specId
    return matchesSearch && matchesSpec
  })

  const handleBook = async (e) => {
    e.preventDefault()
    if (!selectedDoctor || !selectedSlot) return
    setSubmitting(true)
    try {
      const res = await api.post('/appointments', {
        doctor_id: selectedDoctor.id,
        appointment_date: selectedDate,
        start_time: `${selectedSlot}:00`,
        reason_for_visit: reason || undefined,
      })
      showToast(`Confirmed booking ID: ${res.data.appointment_code}`, 'success')
      navigate('/patient/appointments')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <Spinner label="Loading approved doctors..." />

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="card">
          <h2 className="text-lg font-bold text-navy-900">1. Select a Specialist</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search doctor name..."
                className="input-field pl-9"
              />
            </div>
            <select
              value={specId}
              onChange={(e) => setSpecId(e.target.value)}
              className="input-field"
            >
              <option value="">All Specializations</option>
              {specs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {filteredDoctors.map((doc) => {
            const isSelected = selectedDoctor?.id === doc.id
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedDoctor(doc)}
                className={`card text-left transition ${
                  isSelected ? 'border-2 border-teal-600 ring-2 ring-teal-500/20' : 'hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-navy-900">{doc.full_name}</h3>
                    <p className="text-xs font-semibold text-teal-700">{doc.specialization_name}</p>
                  </div>
                  <span className="text-sm font-extrabold text-navy-900">
                    {formatCurrency(doc.consultation_fee)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {doc.qualifications} • {doc.experience_years} yrs exp
                </p>
                <p className="mt-1 text-xs text-slate-500">{doc.clinic_name}</p>
              </button>
            )
          })}
        </div>
      </div>

      <div className="lg:col-span-1">
        <form onSubmit={handleBook} className="card sticky top-24">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-teal-600" />
            <h2 className="text-lg font-bold text-navy-900">2. Choose Date & Slot</h2>
          </div>

          {!selectedDoctor ? (
            <p className="mt-4 text-sm text-slate-500">
              Click on any doctor card on the left to view live available slots.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-sm font-bold text-navy-900">{selectedDoctor.full_name}</p>
                <p className="text-xs text-teal-700">
                  {selectedDoctor.specialization_name} • {formatCurrency(selectedDoctor.consultation_fee)}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-600">Slots</label>
                {slotsLoading ? (
                  <p className="text-xs text-slate-500">Loading slots...</p>
                ) : slots.length === 0 ? (
                  <p className="text-xs text-slate-500">No slots available on this date.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {slots.map((s) => (
                      <button
                        key={s.start_time}
                        type="button"
                        disabled={!s.is_available}
                        onClick={() => setSelectedSlot(s.start_time)}
                        className={`rounded-lg border px-2 py-2 text-xs font-semibold ${
                          !s.is_available
                            ? 'cursor-not-allowed bg-slate-100 text-slate-400 line-through'
                            : selectedSlot === s.start_time
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-200 text-navy-900 hover:border-teal-400'
                        }`}
                      >
                        {formatTimeShort(s.start_time)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Reason for Visit
                </label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="input-field"
                  placeholder="Optional symptoms or notes..."
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedSlot}
                className="btn-teal w-full"
              >
                {submitting ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
