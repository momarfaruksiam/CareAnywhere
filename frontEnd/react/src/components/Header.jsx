import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { FaRegUser } from 'react-icons/fa'
import { useAuth } from '../contexts/AuthContext'
import { useChat } from '../contexts/ChatContext'

export default function Header() {
    const navigate = useNavigate()
    const { user, signOut } = useAuth()
    const { createChat, sending } = useChat()
    const [error, setError] = useState('')
    const [accountOpen, setAccountOpen] = useState(false)
    const accountRef = useRef(null)
    const accountButton = useRef(null)
    const isAssistantPage = useLocation().pathname === '/'

    useEffect(() => {
        if (!accountOpen) return

        function closeOutside(event) {
            if (!accountRef.current?.contains(event.target)) setAccountOpen(false)
        }

        document.addEventListener('pointerdown', closeOutside)
        return () => document.removeEventListener('pointerdown', closeOutside)
    }, [accountOpen])

    async function leaveAccount() {
        try {
            await signOut()
            setAccountOpen(false)
            navigate('/', { replace: true })
        } catch (error) {
            setError(error.message)
        }
    }
    return (
        <header className='border-b border-border pb-4 pt-2 select-none'>
            <div className='flex justify-between items-center flex-wrap gap-1 md:gap-2 px-2'>
                <Link
                    to='/'
                    className='flex items-center justify-center gap-2 cursor-pointer order-1'>
                    <span className='font-bold text-xl md:text-4xl text-white p-1 bg-blue-400'>+</span>
                    <div>
                        <h1 className='font-semibold md:text-md text-sm'>CareAnywhere AI</h1>
                        <p className='text-xs text-subtext font-medium'>Your AI Medical Assistant</p>
                    </div>
                </Link>
                <div className='flex gap-2 text-xs md:text-sm md:order-2 order-3 md:w-auto w-full md:mt-0 mt-4'>
                    <div className="mx-auto">
                        <button
                            onClick={() => navigate('/')}
                            className={`${isAssistantPage && 'bg-border'} hover:bg-border/50 px-4 p-2 font-semibold rounded`}
                        >
                            Assistant
                        </button>
                        <button
                            onClick={() => navigate('/nearby-healthcares')}
                            className={`${!isAssistantPage && 'bg-border'} hover:bg-border/50 px-4 p-2 font-semibold rounded`}
                        >
                            Nearby Healthcare
                        </button>
                    </div>
                </div>
                <div className="md:order-3 order-2">
                    <ul className='flex gap-2 text-xs md:text-sm font-medium'>
                        <li>
                            <button
                                type='button'
                                disabled={sending}
                                onClick={() => {
                                    createChat()
                                    navigate('/', { state: { newChat: true } })
                                }}
                                className='hover:bg-border/50 p-2 rounded text-subtext cursor-pointer'
                            >
                                + New Chats
                            </button>
                        </li>
                        <li ref={accountRef} className='relative' onKeyDown={event => {
                            if (event.key === 'Escape' && accountOpen) {
                                setAccountOpen(false)
                                accountButton.current?.focus()
                            }
                        }}>
                            <button
                                ref={accountButton}
                                type='button'
                                aria-label='Account'
                                aria-expanded={accountOpen}
                                aria-controls='header-account-options'
                                onClick={() => setAccountOpen(open => !open)}
                                className='rounded p-2 text-base text-subtext hover:bg-border/50 focus-visible:outline-2 focus-visible:outline-main'
                            >
                                <FaRegUser aria-hidden='true' />
                            </button>
                            <div
                                id='header-account-options'
                                hidden={!accountOpen}
                                className='absolute right-0 z-50 mt-2 w-44 rounded-lg border border-border bg-card p-1 shadow-lg'
                            >
                                {user ? (
                                    <>
                                        <p className='truncate px-3 py-2' title={user.email}>{user.name}</p>
                                        <button type='button' onClick={leaveAccount} className='w-full rounded px-3 py-2 text-left hover:bg-border/50'>Sign out</button>
                                    </>
                                ) : (
                                    <>
                                        <Link to='/sign-in' onClick={() => setAccountOpen(false)} className='block rounded px-3 py-2 hover:bg-border/50'>Sign In</Link>
                                        <Link to='/sign-up' onClick={() => setAccountOpen(false)} className='block rounded px-3 py-2 hover:bg-border/50'>Sign Up</Link>
                                    </>
                                )}
                            </div>
                        </li>
                    </ul>
                </div>
            </div>
            {error && <p role='alert' className='px-2 text-sm text-red-500'>{error}</p>}
        </header>
    )
}
