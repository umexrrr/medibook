export default function Terms() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card space-y-4">
        <h1 className="text-3xl font-extrabold text-navy-900">Terms & Conditions</h1>
        <p className="text-xs text-slate-500">Effective Date: December 2026</p>
        <p className="text-sm leading-relaxed text-slate-700">
          By using MediBook, you agree to provide accurate registration information and use the
          appointment booking engine responsibly.
        </p>
        <h2 className="pt-2 text-lg font-bold text-navy-900">1. Appointment Bookings</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          Appointments are subject to doctor availability and confirmation. Cancelled slots are
          released back to the public schedule if they remain in the future.
        </p>
        <h2 className="pt-2 text-lg font-bold text-navy-900">2. Demo Payment Disclaimer</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          The current payment module operates in simulated Demo Mode for academic demonstration.
          No real financial transactions or card charges occur.
        </p>
      </div>
    </div>
  )
}
