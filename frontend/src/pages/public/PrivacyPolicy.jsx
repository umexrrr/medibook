export default function PrivacyPolicy() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="card space-y-4">
        <h1 className="text-3xl font-extrabold text-navy-900">Privacy Policy</h1>
        <p className="text-xs text-slate-500">Effective Date: December 2026</p>
        <p className="text-sm leading-relaxed text-slate-700">
          MediBook respects patient and clinician privacy. Personal details, appointment records,
          and consultation notes are stored securely in our relational database and protected using
          role-based access control and ownership verification.
        </p>
        <h2 className="pt-2 text-lg font-bold text-navy-900">1. Data We Collect</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          We collect account registration details (name, email, phone), patient profile attributes,
          doctor credentials, and appointment scheduling records required to deliver the service.
        </p>
        <h2 className="pt-2 text-lg font-bold text-navy-900">2. Access & Security</h2>
        <p className="text-sm leading-relaxed text-slate-700">
          Passwords are hashed using bcrypt. API requests are authenticated via signed JWT tokens.
          Doctors can only access records of patients who have booked appointments with them.
        </p>
      </div>
    </div>
  )
}
