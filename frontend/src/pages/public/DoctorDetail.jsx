import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Calendar, Clock, MapPin, Star, Stethoscope } from 'lucide-react'
import api, { extractErrorMessage } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import Spinner from '../../components/common/Spinner'
import { DAY_NAMES, formatCurrency, formatTimeShort } from '../../utils/formatters'

export default function DoctorDetail() {
  const { id } = useParams()
  const { user, isAuthenticated } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [doctor, setDoctor] = useState(null)
  const [rules, setRules] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]
  const [selectedDate, setSelectedDate] = useState(tomorrow)
  const [slots, setSlots] = useState([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState('')
  const [reason, setReason] = useState('')
  const [booking, setBooking] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get(`/doctors/${id}`),
      api.get(`/availability/doctor/${id}/rules`),
      api.get(`/reviews/doctor/${id}`),
    ])
      .then(([docRes, rulesRes, revRes]) => {
        setDoctor(docRes.data)
        setRules(rulesRes.data)
        setReviews(revRes.data)
      })
      .catch(() => setDoctor(null))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (!selectedDate) return
    setSlotsLoading(true)
    setSelectedSlot('')
    api
      .get(`/availability/doctor/${id}/slots`, { params: { date: selectedDate } })
      .then((res) => setSlots(res.data))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false))
  }, [id, selectedDate])

  const handleBook = async (e) => {
    e.preventDefault()
    if (!isAuthenticated) {
      showToast('Please sign in as a patient to book an appointment.', 'info')
      navigate('/login')
      return
    }
    if (user?.role !== 'patient') {
      showToast('Only patient accounts can book appointments.', 'error')
      return
    }
    if (!selectedSlot) {
      showToast('Please select an available time slot.', 'error')
      return
    }

    setBooking(true)
    try {
      const res = await api.post('/appointments', {
        doctor_id: Number(id),
        appointment_date: selectedDate,
        start_time: `${selectedSlot}:00`,
        reason_for_visit: reason || undefined,
      })
      showToast(`Appointment ${res.data.appointment_code} booked successfully!`, 'success')
      navigate('/patient/appointments')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setBooking(false)
    }
  }

  if (loading) return <Spinner label="Loading doctor profile..." />
  if (!doctor) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-navy-900">Doctor Not Found</h2>
        <Link to="/find-doctors" className="btn-primary mt-4">
          Back to Find Doctors
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left: Doctor Info & Schedule */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                  <Stethoscope className="h-3.5 w-3.5" />
                  {doctor.specialization_name}
                </span>
                <h1 className="mt-3 text-2xl font-extrabold text-navy-900 sm:text-3xl">
                  {doctor.full_name}
                </h1>
                <p className="mt-1 text-sm font-medium text-slate-600">{doctor.qualifications}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Consultation Fee</p>
                <p className="text-2xl font-extrabold text-navy-900">
                  {formatCurrency(doctor.consultation_fee)}
                </p>
                {doctor.review_count > 0 && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    {doctor.average_rating} ({doctor.review_count} reviews)
                  </p>
                )}
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-700">{doctor.bio}</p>

            <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 text-teal-600" />
                <div>
                  <p className="font-semibold text-navy-900">{doctor.clinic_name}</p>
                  <p className="text-xs text-slate-500">
                    {doctor.clinic_address}, {doctor.city}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 text-teal-600" />
                <div>
                  <p className="font-semibold text-navy-900">
                    {doctor.experience_years} Years Experience
                  </p>
                  <p className="text-xs text-slate-500">Verified MediBook Specialist</p>
                </div>
              </div>
            </div>
          </div>

          {/* Weekly Schedule */}
          <div className="card">
            <h2 className="text-lg font-bold text-navy-900">Weekly Consultation Hours</h2>
            {rules.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No weekly hours configured yet.</p>
            ) : (
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {rules.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-semibold text-navy-900">{DAY_NAMES[r.day_of_week]}</span>
                    <span className="text-xs text-slate-600">
                      {formatTimeShort(r.start_time)} – {formatTimeShort(r.end_time)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reviews */}
          <div className="card">
            <h2 className="text-lg font-bold text-navy-900">Patient Reviews</h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No reviews yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {reviews.map((rev) => (
                  <div key={rev.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-navy-900">
                        {rev.patient_name}{' '}
                        {rev.is_demo && (
                          <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            Demo
                          </span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                        {rev.rating}/5
                      </span>
                    </div>
                    {rev.comment && <p className="mt-1.5 text-sm text-slate-600">{rev.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Real-Time Booking Widget */}
        <div className="lg:col-span-1">
          <form onSubmit={handleBook} className="card sticky top-24">
            <div className="flex items-center gap-2 text-navy-900">
              <Calendar className="h-5 w-5 text-teal-600" />
              <h2 className="text-lg font-bold">Book Appointment</h2>
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Select Date
              </label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="input-field"
                required
              />
            </div>

            <div className="mt-4">
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Available Time Slots
              </label>
              {slotsLoading ? (
                <p className="text-xs text-slate-500">Checking live slots...</p>
              ) : slots.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                  No slots available on this date (doctor off or date blocked).
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {slots.map((slot) => (
                    <button
                      key={slot.start_time}
                      type="button"
                      disabled={!slot.is_available}
                      onClick={() => setSelectedSlot(slot.start_time)}
                      className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                        !slot.is_available
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                          : selectedSlot === slot.start_time
                          ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-navy-900 hover:border-teal-400'
                      }`}
                    >
                      {formatTimeShort(slot.start_time)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Reason for Visit (Optional)
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly describe your symptoms or consultation purpose..."
                className="input-field"
              />
            </div>

            <button type="submit" disabled={booking || !selectedSlot} className="btn-teal mt-5 w-full">
              {booking ? 'Booking...' : 'Confirm Appointment'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
