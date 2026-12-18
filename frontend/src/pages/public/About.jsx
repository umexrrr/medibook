import { ShieldCheck, Users, Clock, Award } from 'lucide-react'

export default function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">About MediBook</h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600">
        MediBook is a full-stack Doctor Appointment Booking and Hospital Management System designed
        to streamline outpatient scheduling, clinical workflows, and hospital administration.
      </p>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {[
          {
            icon: ShieldCheck,
            title: 'Verified Specialists',
            desc: 'Every doctor profile undergoes administrator verification before becoming publicly bookable.',
          },
          {
            icon: Clock,
            title: 'Zero Double-Booking',
            desc: 'Transactional slot locking and PostgreSQL constraints prevent concurrent booking conflicts.',
          },
          {
            icon: Users,
            title: 'Role-Based Portals',
            desc: 'Dedicated dashboards for Patients, Doctors, and Administrators with strict ownership checks.',
          },
          {
            icon: Award,
            title: 'Digital Clinical Records',
            desc: 'Consultation notes, digital prescriptions, notifications, and downloadable confirmations in one place.',
          },
        ].map((item) => {
          const Icon = item.icon
          return (
            <div key={item.title} className="card">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-navy-900">{item.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{item.desc}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
