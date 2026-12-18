import {
  Activity,
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  ShieldAlert,
  Stethoscope,
  UserCheck,
  Users,
} from 'lucide-react'
import DashboardShell from './DashboardShell'

const adminNav = [
  { to: '/admin/dashboard', label: 'Analytics Overview', icon: LayoutDashboard },
  { to: '/admin/doctors', label: 'Doctor Management', icon: UserCheck },
  { to: '/admin/patients', label: 'Patient Management', icon: Users },
  { to: '/admin/appointments', label: 'All Appointments', icon: CalendarDays },
  { to: '/admin/specializations', label: 'Specializations', icon: Stethoscope },
  { to: '/admin/reports', label: 'Reports & CSV', icon: BarChart3 },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldAlert },
]

export default function AdminLayout() {
  return <DashboardShell roleLabel="Admin Console" navItems={adminNav} />
}
