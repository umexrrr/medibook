import { Link } from 'react-router-dom'
import { HeartPulse, Mail, MapPin, Phone } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-navy-950 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2.5 text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600">
              <HeartPulse className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">MediBook</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            A modern doctor appointment booking and hospital management platform built for seamless
            patient care, doctor scheduling, and clinical operations.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-white">Platform</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/find-doctors" className="hover:text-teal-400">Find Doctors</Link></li>
            <li><Link to="/specializations" className="hover:text-teal-400">Specializations</Link></li>
            <li><Link to="/how-it-works" className="hover:text-teal-400">How It Works</Link></li>
            <li><Link to="/about" className="hover:text-teal-400">About Us</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-white">Legal & Support</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/contact" className="hover:text-teal-400">Contact Us</Link></li>
            <li><Link to="/privacy-policy" className="hover:text-teal-400">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-teal-400">Terms & Conditions</Link></li>
            <li><Link to="/login" className="hover:text-teal-400">Portal Login</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-white">Contact Info</h4>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-teal-400" />
              <span>12 MG Road, Indore, MP 452001</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-teal-400" />
              <span>+91 731 400 2026</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-teal-400" />
              <span>support@medibook.demo</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} MediBook Healthcare Platform. B.Tech CSE 7th Semester Major Project.
      </div>
    </footer>
  )
}
