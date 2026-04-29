import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { login, resendVerification } from '../services/api'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { mutate, isPending, error } = useMutation({
    mutationFn: login,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['me'] })
      navigate('/')
    },
  })

  const {
    mutate: sendResend,
    isPending: resendPending,
    isSuccess: resendSent,
  } = useMutation({ mutationFn: () => resendVerification(email) })

  const handleSubmit = (e) => {
    e.preventDefault()
    mutate({ email, password })
  }

  const rawMessage = error?.response?.data?.message ?? error?.message
  const notVerified = rawMessage === 'EMAIL_NOT_VERIFIED'
  const errorMsg = notVerified ? 'You need to verify your email before signing in.' : rawMessage

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="w-full max-w-md bg-gray-900 rounded-2xl p-8 shadow-xl">
        {/* Hidden on mobile — title is shown in Navbar instead */}
        <h1 className="hidden md:block text-3xl font-bold text-white mb-2">Welcome back</h1>
        <p className="text-gray-400 mb-8">Sign in to your account</p>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-300 text-sm">
            <p>{errorMsg}</p>
            {notVerified && (
              <div className="mt-2">
                {resendSent ? (
                  <p className="text-green-400">Verification email sent — check your inbox.</p>
                ) : (
                  <button
                    onClick={() => sendResend()}
                    disabled={resendPending}
                    className="text-sm text-yellow-400 hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {resendPending ? 'Sending…' : 'Resend verification email'}
                  </button>
                )}
              </div>
            )}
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
            <label className="block text-sm text-gray-300 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-green-500 transition"
            />
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="w-full bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition cursor-pointer"
          >
            {isPending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-gray-400 text-sm">
          No account?{' '}
          <Link to="/register" className="text-green-400 hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  )
}
