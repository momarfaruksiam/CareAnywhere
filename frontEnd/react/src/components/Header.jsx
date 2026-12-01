import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FaRegUser } from 'react-icons/fa'

export default function Header() {
    const navigate = useNavigate()
    const isAssistantPage = useLocation().pathname === '/'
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
                                onClick={() => navigate('/', { state: { newChat: true } })}
                                className='hover:bg-border/50 p-2 rounded text-subtext cursor-pointer'
                            >
                                + New Chats
                            </button>
                        </li>
                        <li className='hover:bg-border/50 p-2 rounded text-subtext cursor-pointer text-sm md:text-xl'><FaRegUser /></li>
                    </ul>
                </div>
            </div>
        </header>
    )
}
