import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { ErrorMessage } from '../../components/common/ErrorMessage'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { useAuth } from '../../hooks/useAuth'
import { register as createAccount } from './authService'

const schema = z.object({
  displayName: z.string().min(2, 'Use at least 2 characters.'),
  email: z.email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
})
type FormValues = z.infer<typeof schema>

export function Register() {
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  })

  if (authLoading) return <LoadingSpinner label="Checking your session…" />
  if (user) return <Navigate to="/dashboard" replace />

  async function onSubmit(values: FormValues) {
    setServerError('')
    try {
      await createAccount(values.email, values.password, values.displayName)
      navigate('/dashboard')
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Unable to create your account.')
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-visual">
        <div className="auth-brand"><span className="brand-mark">N</span> NEUROFLOW BIOSENSE</div>
        <div className="auth-quote">
          <span className="auth-leaf">01 / GROW</span>
          <p>Follow the small changes. Discover the bigger picture.</p>
          <span>Connecting Biology, Nature and Intelligent Insights.</span>
        </div>
        <div className="auth-visual-foot">A little more life in every cycle.</div>
      </section>
      <section className="auth-form-side">
        <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <p className="eyebrow">START YOUR JOURNEY</p>
          <h1>Create your account</h1>
          <p className="muted">Your growing notes, all in one place.</p>
          {serverError && <ErrorMessage message={serverError} />}
          <label className="field">
            <span>Your name</span>
            <input autoComplete="name" placeholder="Garden keeper" {...register('displayName')} />
            {errors.displayName && <small className="field-error">{errors.displayName.message}</small>}
          </label>
          <label className="field">
            <span>Email address</span>
            <input type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} />
            {errors.email && <small className="field-error">{errors.email.message}</small>}
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" autoComplete="new-password" placeholder="At least 8 characters" {...register('password')} />
            {errors.password && <small className="field-error">{errors.password.message}</small>}
          </label>
          <button className="button button-primary full-width" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </button>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </form>
      </section>
    </div>
  )
}
