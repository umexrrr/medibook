import { useState } from 'react'
import { Link } from 'react-router-dom'
import api, { extractErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'

export default function ForgotPassword() {
  const { showToast } = useToast()
  const [email, setEmail] = useState('')
  const [demoToken, setDemoToken] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.post('/auth/forgot-password', { email })
      showToast(res.data.message, 'success')
      if (res.data.demo_reset_token) {
        setDemoToken(res.data.demo_reset_token)
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card">
        <h1 className="text-2xl font-extrabold text-navy-900">Forgot Password</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter your registered email to generate a password reset token.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="input-field"
          />
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Generating...' : 'Send Reset Instructions'}
          </button>
        </form>

        {demoToken && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-bold">Local Dev Reset Token (SMTP not configured):</p>
            <p className="mt-1 break-all font-mono">{demoToken}</p>
            <Link
              to={`/reset-password?token=${encodeURIComponent(demoToken)}`}
              className="mt-2 inline-block font-semibold text-teal-700 underline"
            >
              Proceed to Reset Password →
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
