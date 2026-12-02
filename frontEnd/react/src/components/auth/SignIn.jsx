import { useRef, useState } from 'react'
import { LuArrowLeft, LuEye, LuEyeOff } from 'react-icons/lu'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

function AuthField({ name, label, type = 'text', autoComplete, error, hint, maxLength }) {
    const [visible, setVisible] = useState(false)
    const password = type === 'password'
    const inputId = 'account-' + name
    const descriptionId = error || hint ? inputId + '-description' : undefined
    const VisibilityIcon = visible ? LuEyeOff : LuEye

    return (
        <div className='space-y-1.5'>
            <label htmlFor={inputId} className='block text-sm font-medium'>{label}</label>
            <div className='relative'>
                <input
                    id={inputId}
                    name={name}
                    type={password && visible ? 'text' : type}
                    autoComplete={autoComplete}
                    autoCapitalize={name === 'name' ? 'words' : 'none'}
                    spellCheck={false}
                    maxLength={maxLength}
                    required
                    aria-invalid={error ? true : undefined}
                    aria-describedby={descriptionId}
                    className={`min-h-11 w-full rounded-lg border bg-bg px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-main/50 ${password ? 'pr-12' : ''} ${error ? 'border-red-500' : 'border-border'}`}
                />
                {password && (
                    <button
                        type='button'
                        onClick={() => setVisible(previous => !previous)}
                        aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
                        aria-controls={inputId}
                        className='absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-subtext hover:text-main focus-visible:outline-2 focus-visible:outline-main'
                    >
                        <VisibilityIcon aria-hidden='true' />
                    </button>
                )}
            </div>
            {(error || hint) && (
                <p id={descriptionId} className={error ? 'text-sm text-red-600' : 'text-xs text-subtext'}>
                    {error || hint}
                </p>
            )}
        </div>
    )
}

export default function SignIn({ registration = false }) {
    const { loggedIn, loading, signIn, signUp } = useAuth()
    const navigate = useNavigate()
    const submittingRef = useRef(false)
    const [submitting, setSubmitting] = useState(false)
    const [fieldErrors, setFieldErrors] = useState({})
    const [error, setError] = useState('')
    const title = registration ? 'Create your account' : 'Sign in to CareAnywhere'

    async function submit(event) {
        event.preventDefault()
        if (submittingRef.current) return

        const form = event.currentTarget
        const { name, email, password, confirmPassword } = Object.fromEntries(new FormData(form))
        const errors = {}
        const passwordBytes = new TextEncoder().encode(password).length
        if (registration && !name.trim()) errors.name = 'Enter your name.'
        if (!email.trim() || form.elements.email.validity.typeMismatch) errors.email = 'Enter a valid email address.'
        if (!password) errors.password = 'Enter your password.'
        else if (registration && password.length < 8) errors.password = 'Use at least 8 characters.'
        else if (passwordBytes > 72) errors.password = 'Use a shorter password. The limit is 72 bytes.'
        if (registration && !confirmPassword) errors.confirmPassword = 'Confirm your password.'
        else if (registration && password !== confirmPassword) errors.confirmPassword = 'Passwords must match.'

        setError('')
        setFieldErrors(errors)
        const firstError = Object.keys(errors)[0]
        if (firstError) {
            form.elements.namedItem(firstError)?.focus()
            return
        }

        submittingRef.current = true
        setSubmitting(true)
        try {
            const credentials = { email: email.trim(), password }
            if (registration) {
                await signUp({ ...credentials, name: name.trim(), confirmPassword })
            } else {
                await signIn(credentials)
            }
            navigate('/', { replace: true, state: { accountMessage: registration ? 'Account created.' : 'Signed in.' } })
        } catch (failure) {
            if (failure instanceof TypeError) {
                setError('Could not reach CareAnywhere. Check your connection and try again.')
            } else {
                setError(failure.message)
            }
        } finally {
            submittingRef.current = false
            setSubmitting(false)
        }
    }

    if (loading) return <p role='status' className='p-4 text-subtext'>Checking your session…</p>
    if (loggedIn) return <Navigate to='/' replace />

    return (
        <main className='flex-1 overflow-y-auto px-4 py-6 sm:py-10'>
            <div className='mx-auto w-full max-w-md'>
                <Link to='/' className='mb-4 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-subtext hover:text-main'>
                    <LuArrowLeft aria-hidden='true' /> Back to Assistant
                </Link>

                <section aria-labelledby='account-title' className='rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8'>
                    <h2 id='account-title' className='text-2xl font-semibold tracking-tight'>{title}</h2>
                    <p className='mt-2 text-sm leading-relaxed text-subtext'>
                        {registration
                            ? 'Save your conversations and pick up where you left off.'
                            : 'Open your saved conversations and continue chatting.'}
                    </p>

                    <form onSubmit={submit} noValidate className='mt-6' onChange={event => {
                        const { name } = event.target
                        if (error) setError('')
                        if (fieldErrors[name] || (name === 'password' && fieldErrors.confirmPassword)) {
                            setFieldErrors(previous => {
                                const next = { ...previous, [name]: undefined }
                                if (name === 'password') next.confirmPassword = undefined
                                return next
                            })
                        }
                    }}>
                        <fieldset disabled={submitting} className='min-w-0 space-y-4'>
                            {registration && <AuthField name='name' label='Name' autoComplete='name' maxLength={100} error={fieldErrors.name} />}
                            <AuthField name='email' label='Email' type='email' autoComplete='email' maxLength={254} error={fieldErrors.email} />
                            <AuthField name='password' label='Password' type='password' autoComplete={registration ? 'new-password' : 'current-password'}
                                error={fieldErrors.password} hint={registration ? 'Use at least 8 characters.' : undefined} />
                            {registration && <AuthField name='confirmPassword' label='Confirm password' type='password' autoComplete='new-password' error={fieldErrors.confirmPassword} />}

                            {error && <p role='alert' className='rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-text'>{error}</p>}
                            <button type='submit' className='min-h-11 w-full rounded-lg bg-main px-4 py-2 font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-main disabled:opacity-50'>
                                {submitting ? (registration ? 'Creating account…' : 'Signing in…') : (registration ? 'Create account' : 'Sign in')}
                            </button>
                            {submitting && <span role='status' className='sr-only'>Submitting your account details.</span>}
                        </fieldset>
                    </form>

                    <p className='mt-5 border-t border-border pt-4 text-center text-sm text-subtext'>
                        {registration ? 'Already have an account? ' : 'Need an account? '}
                        <Link to={registration ? '/sign-in' : '/sign-up'} className='font-semibold text-main underline underline-offset-2'>
                            {registration ? 'Sign in' : 'Sign up'}
                        </Link>
                    </p>
                </section>
            </div>
        </main>
    )
}
