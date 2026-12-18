import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Stethoscope } from 'lucide-react'
import api from '../../services/api'
import Spinner from '../../components/common/Spinner'

export default function Specializations() {
  const [specs, setSpecs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/specializations')
      .then((r) => setSpecs(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-navy-900">Medical Specializations</h1>
      <p className="mt-2 text-sm text-slate-600">
        Explore all active medical departments available on MediBook.
      </p>

      {loading ? (
        <Spinner label="Loading specializations..." />
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {specs.map((spec) => (
            <Link
              key={spec.id}
              to={`/find-doctors?specialization_id=${spec.id}`}
              className="card group transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Stethoscope className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-navy-50 px-3 py-1 text-xs font-bold text-navy-800">
                  {spec.doctor_count} Approved Doctors
                </span>
              </div>
              <h2 className="mt-4 text-xl font-bold text-navy-900 group-hover:text-teal-700">
                {spec.name}
              </h2>
              <p className="mt-2 text-sm text-slate-600">{spec.description}</p>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                Find {spec.name} doctors <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
