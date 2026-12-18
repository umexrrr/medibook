import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MapPin, Search, Star } from 'lucide-react'
import api from '../../services/api'
import Spinner from '../../components/common/Spinner'
import EmptyState from '../../components/common/EmptyState'
import { DAY_NAMES, formatCurrency } from '../../utils/formatters'

export default function FindDoctors() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [doctors, setDoctors] = useState([])
  const [specializations, setSpecializations] = useState([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [specId, setSpecId] = useState(searchParams.get('specialization_id') || '')
  const [maxFee, setMaxFee] = useState(searchParams.get('max_fee') || '')
  const [availableDay, setAvailableDay] = useState(searchParams.get('available_day') || '')

  useEffect(() => {
    api.get('/specializations').then((r) => setSpecializations(r.data)).catch(() => {})
  }, [])

  const fetchDoctors = () => {
    setLoading(true)
    const params = {}
    if (search.trim()) params.search = search.trim()
    if (specId) params.specialization_id = specId
    if (maxFee) params.max_fee = maxFee
    if (availableDay !== '') params.available_day = availableDay

    api
      .get('/doctors', { params })
      .then((r) => setDoctors(r.data))
      .catch(() => setDoctors([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchDoctors()
  }, [searchParams])

  const applyFilters = (e) => {
    e.preventDefault()
    const next = new URLSearchParams()
    if (search.trim()) next.set('search', search.trim())
    if (specId) next.set('specialization_id', specId)
    if (maxFee) next.set('max_fee', maxFee)
    if (availableDay !== '') next.set('available_day', availableDay)
    setSearchParams(next)
  }

  const clearFilters = () => {
    setSearch('')
    setSpecId('')
    setMaxFee('')
    setAvailableDay('')
    setSearchParams({})
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-extrabold text-navy-900">Find Approved Doctors</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search verified specialists by name, specialization, day availability, and consultation fee.
        </p>
      </div>

      <form onSubmit={applyFilters} className="card mt-6 grid gap-4 md:grid-cols-5">
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Doctor Name / Clinic / City
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g. Aarav, Cardiology, Indore"
              className="input-field pl-9"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Specialization</label>
          <select
            value={specId}
            onChange={(e) => setSpecId(e.target.value)}
            className="input-field"
          >
            <option value="">All Departments</option>
            {specializations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Available Day</label>
          <select
            value={availableDay}
            onChange={(e) => setAvailableDay(e.target.value)}
            className="input-field"
          >
            <option value="">Any Day</option>
            {DAY_NAMES.map((day, idx) => (
              <option key={day} value={idx}>
                {day}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Max Fee (INR)</label>
          <input
            type="number"
            min="0"
            value={maxFee}
            onChange={(e) => setMaxFee(e.target.value)}
            placeholder="e.g. 1000"
            className="input-field"
          />
        </div>

        <div className="flex items-center gap-3 md:col-span-5">
          <button type="submit" className="btn-teal">
            Apply Filters
          </button>
          <button type="button" onClick={clearFilters} className="btn-secondary">
            Reset
          </button>
        </div>
      </form>

      <div className="mt-8">
        {loading ? (
          <Spinner label="Searching doctors..." />
        ) : doctors.length === 0 ? (
          <EmptyState
            title="No doctors match your filters"
            description="Try clearing some filters or searching for another specialization."
            action={
              <button onClick={clearFilters} className="btn-primary">
                Show All Doctors
              </button>
            }
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {doctors.map((doc) => (
              <div key={doc.id} className="card flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-navy-900">{doc.full_name}</h3>
                      <p className="text-sm font-semibold text-teal-700">
                        {doc.specialization_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{doc.qualifications}</p>
                    </div>
                    {doc.review_count > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                        {doc.average_rating} ({doc.review_count})
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-sm text-slate-600 line-clamp-2">{doc.bio}</p>

                  <div className="mt-4 space-y-1 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-teal-600" />
                      <span>
                        {doc.clinic_name || 'MediBook Clinic'} • {doc.city || 'Indore'}
                      </span>
                    </p>
                    <p>{doc.experience_years} years of clinical experience</p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xs text-slate-500">Consultation Fee</p>
                    <p className="text-base font-extrabold text-navy-900">
                      {formatCurrency(doc.consultation_fee)}
                    </p>
                  </div>
                  <Link to={`/doctors/${doc.id}`} className="btn-primary">
                    View Profile & Book
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
