import { Navigate, Route, Routes } from 'react-router-dom'
import PublicLayout from '../layouts/PublicLayout'
import PatientLayout from '../layouts/PatientLayout'
import DoctorLayout from '../layouts/DoctorLayout'
import AdminLayout from '../layouts/AdminLayout'
import ProtectedRoute from '../components/common/ProtectedRoute'

import Home from '../pages/public/Home'
import About from '../pages/public/About'
import FindDoctors from '../pages/public/FindDoctors'
import DoctorDetail from '../pages/public/DoctorDetail'
import Specializations from '../pages/public/Specializations'
import HowItWorks from '../pages/public/HowItWorks'
import Contact from '../pages/public/Contact'
import PrivacyPolicy from '../pages/public/PrivacyPolicy'
import Terms from '../pages/public/Terms'
import Login from '../pages/public/Login'
import Register from '../pages/public/Register'
import ForgotPassword from '../pages/public/ForgotPassword'
import ResetPassword from '../pages/public/ResetPassword'

import PatientDashboard from '../pages/patient/Dashboard'
import BookAppointment from '../pages/patient/BookAppointment'
import PatientAppointments from '../pages/patient/Appointments'
import PatientPayments from '../pages/patient/Payments'
import PatientProfile from '../pages/patient/Profile'

import DoctorDashboard from '../pages/doctor/Dashboard'
import DoctorAppointments from '../pages/doctor/Appointments'
import DoctorAvailability from '../pages/doctor/Availability'
import DoctorPatients from '../pages/doctor/Patients'
import DoctorProfile from '../pages/doctor/Profile'

import AdminDashboard from '../pages/admin/Dashboard'
import AdminDoctors from '../pages/admin/Doctors'
import AdminPatients from '../pages/admin/Patients'
import AdminAppointments from '../pages/admin/Appointments'
import AdminSpecializations from '../pages/admin/Specializations'
import AdminReports from '../pages/admin/Reports'
import AdminAuditLogs from '../pages/admin/AuditLogs'

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/find-doctors" element={<FindDoctors />} />
        <Route path="/doctors/:id" element={<DoctorDetail />} />
        <Route path="/specializations" element={<Specializations />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      {/* Patient Portal */}
      <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
        <Route element={<PatientLayout />}>
          <Route path="/patient/dashboard" element={<PatientDashboard />} />
          <Route path="/patient/book" element={<BookAppointment />} />
          <Route path="/patient/appointments" element={<PatientAppointments />} />
          <Route path="/patient/payments" element={<PatientPayments />} />
          <Route path="/patient/profile" element={<PatientProfile />} />
        </Route>
      </Route>

      {/* Doctor Portal */}
      <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
        <Route element={<DoctorLayout />}>
          <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
          <Route path="/doctor/appointments" element={<DoctorAppointments />} />
          <Route path="/doctor/availability" element={<DoctorAvailability />} />
          <Route path="/doctor/patients" element={<DoctorPatients />} />
          <Route path="/doctor/profile" element={<DoctorProfile />} />
        </Route>
      </Route>

      {/* Admin Portal */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/doctors" element={<AdminDoctors />} />
          <Route path="/admin/patients" element={<AdminPatients />} />
          <Route path="/admin/appointments" element={<AdminAppointments />} />
          <Route path="/admin/specializations" element={<AdminSpecializations />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/audit-logs" element={<AdminAuditLogs />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
