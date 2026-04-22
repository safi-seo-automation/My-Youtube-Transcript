'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { forgotPassword } from '@/app/auth/actions'

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    const formData = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await forgotPassword(formData)
      if (result?.error) setError(result.error)
      if (result?.success) setSuccess(result.success)
    })
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FFF5E6] px-4 py-8">
      <div className="w-full max-w-md bg-white border border-[#E8D5C4] rounded-2xl p-8 shadow-sm">
        {/* Brand */}
        <div className="flex flex-col items-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-[#FAD4C0] flex items-center justify-center text-[#C4724A]">
            <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-[#111827] tracking-tight">Reset password</h1>
            <p className="text-sm text-[#6B7280] mt-1">We&apos;ll email you a reset link</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[#374151]">Email address</label>
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              className="w-full px-3 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E8D5C4] text-[#111827] placeholder-[#9CA3AF] text-sm focus:outline-none focus:border-[#FAD4C0] focus:ring-2 focus:ring-[#FAD4C0]/30 transition-colors"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl px-3 py-2" role="status">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={isPending}
            className="w-full px-4 py-2.5 rounded-xl bg-[#FAD4C0] text-[#7C3A1A] font-semibold text-sm hover:bg-[#f0c4ae] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {isPending ? (
              <span className="w-4 h-4 border-2 border-[#C4724A]/30 border-t-[#7C3A1A] rounded-full animate-spin" />
            ) : 'Send Reset Link'}
          </button>
        </form>

        <p className="text-center text-sm text-[#6B7280] mt-6">
          Remember your password?{' '}
          <Link href="/login" className="text-[#C4724A] font-medium hover:text-[#7C3A1A] transition-colors">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
