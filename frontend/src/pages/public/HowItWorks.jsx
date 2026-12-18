import { Link } from 'react-router-dom'
import { CalendarCheck, CheckCircle2, Search, UserPlus } from 'lucide-react'

export default function HowItWorks() {
  const steps = [
    {
      icon: UserPlus,
      title: '1. Create Your Account',
      desc: 'Register as a patient in seconds, or apply as a doctor for admin verification.',
    },
    {
      icon: Search,
      title: '2. Discover Specialists',
      desc: 'Filter approved doctors by specialization, fee, availability day, or clinic location.',
    },
    {
      icon: CalendarCheck,
      title: '3. Book a Live Time Slot',
      desc: 'Pick a date and choose from dynamically generated slots that respect breaks and blocked dates.',
    },
    {
      icon: CheckCircle2,
      title: '4. Consult & Track History',
      desc: 'Receive doctor confirmation, notifications, consultation notes, and digital prescriptions.',
    },
  ]

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">How MediBook Works</h1>
      <p className="mt-3 text-base text-slate-600">
        Designed for effortless appointment booking and reliable clinical scheduling.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {steps.map((s) => {
          const Icon = s.icon
          return (
            <div key={s.title} className="card">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-teal-400">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-navy-900">{s.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{s.desc}</p>
            </div>
          )
        })}
      </div>

      <div className="mt-10 rounded-2xl bg-navy-900 p-8 text-white">
        <h3 className="text-xl font-bold">Ready to book your first consultation?</h3>
        <p className="mt-2 text-sm text-slate-300">
          Browse our verified doctors and view live available slots right now.
        </p>
        <Link to="/find-doctors" className="btn-teal mt-5">
          Find a Doctor
        </Link>
      </div>
    </div>
  )
}
