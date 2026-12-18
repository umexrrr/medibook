import { useState } from 'react'
import { Mail, MapPin, Phone, Send } from 'lucide-react'
import { useToast } from '../../context/ToastContext'

export default function Contact() {
  const { showToast } = useToast()
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })

  const handleSubmit = (e) => {
    e.preventDefault()
    showToast('Thank you! Your inquiry has been recorded for our support team.', 'success')
    setForm({ name: '', email: '', subject: '', message: '' })
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-navy-900">Contact Us</h1>
      <p className="mt-2 text-sm text-slate-600">
        Have questions about MediBook, doctor onboarding, or clinic partnerships? Reach out below.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="card space-y-5 lg:col-span-1">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 text-teal-600" />
            <div>
              <p className="text-sm font-bold text-navy-900">Headquarters</p>
              <p className="text-sm text-slate-600">12 MG Road, Indore, MP 452001</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-5 w-5 text-teal-600" />
            <div>
              <p className="text-sm font-bold text-navy-900">Phone</p>
              <p className="text-sm text-slate-600">+91 731 400 2026</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 text-teal-600" />
            <div>
              <p className="text-sm font-bold text-navy-900">Support Email</p>
              <p className="text-sm text-slate-600">support@medibook.demo</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field"
                placeholder="you@example.com"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Subject</label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="input-field"
              placeholder="How can we help?"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Message</label>
            <textarea
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="input-field"
              placeholder="Write your message..."
            />
          </div>
          <button type="submit" className="btn-teal">
            <Send className="h-4 w-4" />
            Send Message
          </button>
        </form>
      </div>
    </div>
  )
}
