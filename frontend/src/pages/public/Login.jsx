import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { HeartPulse, LogIn } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { extractErrorMessage } from '../../services/api'

export default function Login() {
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const user = await login(email, password)
      showToast(`Welcome back, ${user.full_name}!`, 'success')
      if (user.role === 'admin') navigate('/admin/dashboard')
      else if (user.role === 'doctor') navigate('/doctor/dashboard')
      else navigate('/patient/dashboard')
    } catch (err) {
      showToast(extractErrorMessage(err, 'Invalid credentials'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail)
    setPassword(demoPass)
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:px-6">
      <div className="card">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-teal-400">
            <HeartPulse className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-navy-900">Sign In to MediBook</h1>
          <p className="mt-1 text-sm text-slate-500">Access your Patient, Doctor, or Admin portal</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-600">Password</label>
              <Link to="/forgot-password" className="text-xs font-semibold text-teal-700 hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              placeholder="••••••••"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            <LogIn className="h-4 w-4" />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-teal-700 hover:underline">
            Register here
          </Link>
        </p>

        {/* Clearly labeled demo credentials */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Demo Evaluation Accounts
          </p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('patient1@medibook.demo', 'Patient@123')}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-navy-900 hover:border-teal-500"
            >
              Demo Patient
            </button>
            <button
              type="button"
              onClick={() => fillDemo('aarav.sharma@medibook.demo', 'Doctor@123')}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-navy-900 hover:border-teal-500"
            >
              Demo Doctor
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@medibook.demo', 'Admin@123')}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-navy-900 hover:border-teal-500"
            >
              Demo Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
