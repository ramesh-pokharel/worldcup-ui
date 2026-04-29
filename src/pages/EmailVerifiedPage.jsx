import { Link } from 'react-router-dom'

export default function EmailVerifiedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="w-full max-w-md bg-gray-900 rounded-2xl p-8 shadow-xl text-center border border-gray-800">
        <div className="text-6xl mb-4">✅</div>
        <h2 className="text-2xl font-bold text-white mb-2">Email verified!</h2>
        <p className="text-gray-400 mb-8">
          Your account is now active. You can sign in and start making predictions.
        </p>
        <Link
          to="/login"
          className="bg-green-600 hover:bg-green-500 text-white px-8 py-3 rounded-lg text-sm font-semibold transition"
        >
          Sign in
        </Link>
      </div>
    </div>
  )
}
