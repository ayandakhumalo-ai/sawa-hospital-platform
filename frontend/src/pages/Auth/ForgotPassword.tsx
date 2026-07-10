import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowLeft, MailCheck } from 'lucide-react'
import { useForgotPassword } from '@/hooks/useAuth'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const forgotPassword = useForgotPassword()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    // Always show the generic success message regardless of API outcome —
    // never reveal whether an account exists for this email.
    forgotPassword.mutate(email, {
      onSettled: () => setSubmitted(true),
    })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-900">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Activity size={26} />
          </div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">SAWA</h1>
        </div>

        <div className="rounded-xl bg-white p-6 shadow-soft ring-1 ring-slate-100 dark:bg-slate-800 dark:ring-slate-700 sm:p-8">
          {submitted ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <div className="rounded-full bg-green-50 p-3 dark:bg-green-900/30">
                <MailCheck size={24} className="text-green-600 dark:text-green-400" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Check your inbox</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                If an account exists for <span className="font-medium">{email}</span>, a password reset link has
                been sent.
              </p>
              <Link to="/login" className="mt-2 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
                Back to sign in
              </Link>
            </div>
          ) : (
            <>
              <h2 className="mb-2 text-lg font-semibold text-slate-900 dark:text-white">Reset your password</h2>
              <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
                Enter your email address and we'll send you a link to reset your password.
              </p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Email address
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@hospital.org"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={forgotPassword.isPending}
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
                >
                  {forgotPassword.isPending ? 'Sending…' : 'Send reset link'}
                </button>
                <Link
                  to="/login"
                  className="flex items-center justify-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  <ArrowLeft size={14} /> Back to sign in
                </Link>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
