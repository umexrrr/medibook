import { CalendarCheck, Clock, LayoutDashboard, User, Users } from 'lucide-react'
import DashboardShell from './DashboardShell'

const doctorNav = [
  { to: '/doctor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/doctor/appointments', label: 'Appointments', icon: CalendarCheck },
  { to: '/doctor/availability', label: 'Availability & Breaks', icon: Clock },
  { to: '/doctor/patients', label: 'My Patients', icon: Users },
  { to: '/doctor/profile', label: 'Doctor Profile', icon: User },
]

export default function DoctorLayout() {
  return <DashboardShell roleLabel="Doctor Portal" navItems={doctorNav} />
}
