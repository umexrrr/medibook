import { CalendarCheck, CreditCard, LayoutDashboard, Search, User } from 'lucide-react'
import DashboardShell from './DashboardShell'

const patientNav = [
  { to: '/patient/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/patient/book', label: 'Book Appointment', icon: Search },
  { to: '/patient/appointments', label: 'My Appointments', icon: CalendarCheck },
  { to: '/patient/payments', label: 'Demo Payments', icon: CreditCard },
  { to: '/patient/profile', label: 'My Profile', icon: User },
]

export default function PatientLayout() {
  return <DashboardShell roleLabel="Patient Portal" navItems={patientNav} />
}
