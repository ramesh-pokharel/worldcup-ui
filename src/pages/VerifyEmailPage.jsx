import { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { verifyEmail, resendVerification } from '../services/api'

export default function VerifyEmailPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const [email, setEmail] = useState(location.state?.email ?? '')
  const [code, setCode]   = useState('')
  const [resent, setResent] = useState(false)

  const { mutate: verify, isPending, isError, error } = useMutation({
    mutationFn: () => verifyEmail({ email, code }),
    onSuccess: () => navigate('/email-verified'),
  })

  const { mutate: resend, isPending: isResending } = useMutation({
    mutationFn: () => resendVerification(email),
    onSuccess: () => {
      setCode('')
      setResent(true)
      setTimeout(() => setResent(false), 4000)
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    verify()
  }

  const errorMsg = error?.response?.data?.message ?? error?.message

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="w-full max-w-md bg-gray-900 rounded-2xl p-8 shadow-xl border border-gray-800">
        <div className="text-5xl mb-4 text-center">📧</div>
        <h2 className="text-2xl font-bold text-white mb-2 text-center">Check your email</h2>
        <p className="text-gray-400 text-sm text-center mb-8">
          We sent a 6-digit code to{' '}
          <span className="text-green-400">{email || 'your email'}</span>.
          Enter it below to verify your account.
        </p>

        {isError && (
          <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-300 text-sm">
            {errorMsg ?? 'Invalid or expired code.'}
          </div>
        )}

        {resent && (
          <div className="mb-4 p-3 bg-green-900/50 border border-green-700 rounded-lg text-green-300 text-sm">
            A new code has been sent.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-green-500 transition"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Verification code</label>
            <input
              type="text"
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
              maxLength={6}
              placeholder="000000"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-4 text-white text-center text-3xl tracking-[0.5em] placeholder-gray-600 focus:outline-none focus:border-green-500 transition font-mono"
            />
          </div>
          <button
            type="submit"
            disabled={isPending || code.length !== 6}
            className="w-full bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition cursor-pointer"
          >
            {isPending ? 'Verifying…' : 'Verify email'}
          </button>
        </form>

        <div className="mt-6 text-center space-y-2">
          <p className="text-gray-500 text-sm">Didn't receive a code?</p>
          <button
            onClick={() => resend()}
            disabled={isResending || !email}
            className="text-green-400 hover:underline text-sm disabled:opacity-50 cursor-pointer"
          >
            {isResending ? 'Sending…' : 'Resend code'}
          </button>
        </div>

        <p className="mt-4 text-center">
          <Link to="/login" className="text-gray-500 hover:text-gray-300 text-sm">
            Back to login
          </Link>
        </p>
      </div>
    </div>
  )
}
