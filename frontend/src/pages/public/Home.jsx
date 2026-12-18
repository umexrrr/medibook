import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Search,
  ShieldCheck,
  Star,
  Stethoscope,
  Users,
} from 'lucide-react'
import api from '../../services/api'
import { formatCurrency } from '../../utils/formatters'

export default function Home() {
  const [stats, setStats] = useState(null)
  const [specializations, setSpecializations] = useState([])
  const [featuredDoctors, setFeaturedDoctors] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSpec, setSelectedSpec] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/public/stats').then((r) => setStats(r.data)).catch(() => {})
    api.get('/specializations').then((r) => setSpecializations(r.data)).catch(() => {})
    api.get('/doctors?featured_only=true&limit=4').then((r) => setFeaturedDoctors(r.data)).catch(() => {})
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (searchTerm.trim()) params.set('search', searchTerm.trim())
    if (selectedSpec) params.set('specialization_id', selectedSpec)
    navigate(`/find-doctors?${params.toString()}`)
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-teal-900 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-3.5 py-1 text-xs font-semibold text-teal-300">
              <ShieldCheck className="h-4 w-4" />
              Verified Doctors • Real-Time Slot Availability
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Book Trusted Doctor Appointments in Seconds.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              MediBook connects patients, doctors, and hospital administrators on one unified
              platform. Discover specialists, view live schedules, and confirm appointments without
              waiting in queues.
            </p>

            {/* Quick Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col gap-3 rounded-2xl bg-white p-3 text-slate-900 shadow-xl sm:flex-row"
            >
              <div className="flex flex-1 items-center gap-2 px-2">
                <Search className="h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Doctor name, clinic, or city..."
                  className="w-full bg-transparent text-sm focus:outline-none"
                />
              </div>
              <select
                value={selectedSpec}
                onChange={(e) => setSelectedSpec(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:outline-none"
              >
                <option value="">All Specializations</option>
                {specializations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn-teal shrink-0">
                Find Doctors
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-slate-300">
              <Link to="/register" className="font-semibold text-teal-300 hover:underline">
                Create Patient Account →
              </Link>
              <span className="text-slate-600">|</span>
              <Link to="/find-doctors" className="hover:text-white">
                Browse All Specialists
              </Link>
            </div>
          </div>

          {/* Live Platform Stats Card */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-6 backdrop-blur-md">
              <Stethoscope className="h-7 w-7 text-teal-300" />
              <p className="mt-4 text-3xl font-extrabold">
                {stats ? stats.approved_doctors : '—'}
              </p>
              <p className="mt-1 text-sm text-slate-300">Verified Doctors</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-6 backdrop-blur-md">
              <Users className="h-7 w-7 text-teal-300" />
              <p className="mt-4 text-3xl font-extrabold">
                {stats ? stats.registered_patients : '—'}
              </p>
              <p className="mt-1 text-sm text-slate-300">Registered Patients</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-6 backdrop-blur-md">
              <CalendarCheck className="h-7 w-7 text-teal-300" />
              <p className="mt-4 text-3xl font-extrabold">
                {stats ? stats.total_appointments : '—'}
              </p>
              <p className="mt-1 text-sm text-slate-300">Appointments Booked</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-6 backdrop-blur-md">
              <CheckCircle2 className="h-7 w-7 text-teal-300" />
              <p className="mt-4 text-3xl font-extrabold">
                {stats ? stats.specializations : '—'}
              </p>
              <p className="mt-1 text-sm text-slate-300">Medical Specialties</p>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Specializations */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">
              Popular Medical Specializations
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Choose a department to explore approved specialists and open time slots.
            </p>
          </div>
          <Link
            to="/specializations"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline"
          >
            View all specializations <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {specializations.slice(0, 6).map((spec) => (
            <Link
              key={spec.id}
              to={`/find-doctors?specialization_id=${spec.id}`}
              className="card group transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Stethoscope className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {spec.doctor_count} Doctors
                </span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-navy-900 group-hover:text-teal-700">
                {spec.name}
              </h3>
              <p className="mt-1 text-sm text-slate-600 line-clamp-2">{spec.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Doctors */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">
                Featured Specialists
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Admin-verified doctors ready for online appointment booking.
              </p>
            </div>
            <Link
              to="/find-doctors"
              className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline"
            >
              Explore all doctors <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredDoctors.map((doc) => (
              <div key={doc.id} className="card flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-base font-bold text-white">
                      {doc.full_name
                        .replace('Dr. ', '')
                        .split(' ')
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join('')}
                    </div>
                    {doc.review_count > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                        {doc.average_rating}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 text-base font-bold text-navy-900">{doc.full_name}</h3>
                  <p className="text-xs font-semibold text-teal-700">{doc.specialization_name}</p>
                  <p className="mt-1 text-xs text-slate-500">{doc.qualifications}</p>
                  <p className="mt-2 text-xs text-slate-600">
                    {doc.experience_years} yrs exp • {doc.city || 'Indore'}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span className="text-slate-500">Consultation</span>
                    <span className="font-bold text-navy-900">
                      {formatCurrency(doc.consultation_fee)}
                    </span>
                  </div>
                  <Link to={`/doctors/${doc.id}`} className="btn-primary w-full">
                    View & Book
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">
            How MediBook Works
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Three simple steps from finding a specialist to completing your consultation.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Search & Filter Doctors',
              desc: 'Browse admin-approved specialists by name, medical department, day availability, and consultation fee.',
              icon: Search,
            },
            {
              step: '02',
              title: 'Pick a Live Time Slot',
              desc: 'Slots are dynamically generated from each doctor’s schedule, excluding breaks, blocked dates, and booked slots.',
              icon: Clock,
            },
            {
              step: '03',
              title: 'Confirm & Manage Online',
              desc: 'Receive an instant unique appointment ID, in-app notifications, digital prescriptions, and demo payment receipts.',
              icon: CalendarCheck,
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div key={item.step} className="card">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-teal-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-2xl font-extrabold text-slate-200">{item.step}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-navy-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Demo Testimonials */}
      <section className="border-t border-slate-200 bg-slate-100/70 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-navy-900 sm:text-2xl">
              Patient Feedback (Demo Data)
            </h2>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              Clearly Labeled Sample Demo Testimonials
            </span>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {[
              {
                name: 'Demo Patient 1',
                quote:
                  'Booking a slot with Dr. Aarav Sharma took under a minute, and rescheduling was effortless.',
              },
              {
                name: 'Demo Patient 2',
                quote:
                  'I loved seeing exact available slots instead of calling the clinic reception multiple times.',
              },
              {
                name: 'Demo Patient 3',
                quote:
                  'Having my digital prescription and appointment history in one dashboard is super convenient.',
              },
            ].map((t, i) => (
              <div key={i} className="card">
                <p className="text-sm italic text-slate-700">“{t.quote}”</p>
                <p className="mt-4 text-xs font-bold text-navy-900">{t.name} • Demo Record</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
