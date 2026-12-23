import { zodResolver } from '@hookform/resolvers/zod'
import { Leaf, Sprout } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { ErrorMessage } from '../../components/common/ErrorMessage'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { useAuth } from '../../hooks/useAuth'
import { login } from './authService'

const schema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
})
type FormValues = z.infer<typeof schema>

export function Login() {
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
      await login(values.email, values.password)
      navigate('/dashboard')
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Unable to sign in.')
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-visual">
        <div className="auth-brand"><span className="brand-mark"><Sprout size={22} /></span> NEUROFLOW BIOSENSE</div>
        <div className="auth-quote">
          <span className="auth-leaf"><Leaf size={22} /></span>
          <p>Every garden is a living system. Let’s understand it together.</p>
          <span>Connecting Biology, Nature and Intelligent Insights.</span>
        </div>
        <div className="auth-visual-foot">A little more life in every cycle.</div>
      </section>
      <section className="auth-form-side">
        <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <p className="eyebrow">WELCOME BACK</p>
          <h1>Sign in to your garden</h1>
          <p className="muted">Pick up where nature left off.</p>
          {serverError && <ErrorMessage message={serverError} />}
          <label className="field">
            <span>Email address</span>
            <input type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} />
            {errors.email && <small className="field-error">{errors.email.message}</small>}
          </label>
          <label className="field">
            <span>Password</span>
            <input type="password" autoComplete="current-password" placeholder="Your password" {...register('password')} />
            {errors.password && <small className="field-error">{errors.password.message}</small>}
          </label>
          <button className="button button-primary full-width" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="auth-switch">New to BioSense? <Link to="/register">Create an account</Link></p>
        </form>
      </section>
    </div>
  )
}
