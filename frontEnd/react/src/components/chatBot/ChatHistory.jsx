import { IoClose } from 'react-icons/io5'
import { LuMessageSquare, LuPencil, LuPlus, LuTrash2 } from 'react-icons/lu'

export default function ChatHistory({
    histories,
    activeId,
    onSelect,
    onDelete,
    onRename,
    onNewChat,
    onClose,
    loading
}) {

    return (
        <div className='fixed inset-0 z-1000 flex'>

            <div
                onClick={onClose}
                className='absolute inset-0 bg-black/50'
            />

            <aside className='relative w-80 max-w-[85vw] h-full bg-card border-r border-border flex flex-col p-3 gap-4'>

                <div className='flex justify-between items-center'>

                    <h2 className='font-semibold text-xl'>
                        Chat History
                    </h2>

                    <button
                        onClick={onClose}
                        aria-label='Close history'
                        className='text-2xl cursor-pointer'
                    >
                        <IoClose />
                    </button>

                </div>

                <button
                    onClick={onNewChat}
                    disabled={loading}
                    className='flex justify-center items-center gap-2 bg-main text-white rounded-lg p-3 font-semibold cursor-pointer disabled:opacity-40'
                >
                    <LuPlus />
                    New Chat
                </button>

                <div className='flex-1 overflow-y-auto flex flex-col gap-2'>

                    {!histories.length && (

                        <p className='text-sm text-subtext text-center py-8'>
                            No conversations yet.
                        </p>

                    )}

                    {histories.map(history => (

                        <div
                            key={history.id}
                            className={`flex items-center gap-2 rounded-lg p-2 ${activeId === history.id
                                    ? 'bg-main/10 text-main'
                                    : 'hover:bg-subtext/10'
                                }`}
                        >

                            <button
                                disabled={loading}
                                onClick={() => onSelect(history.id)}
                                className='flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer disabled:opacity-40'
                            >

                                <LuMessageSquare className='shrink-0' />

                                <div className='min-w-0'>

                                    <p className='truncate text-sm font-medium'>
                                        {history.title}
                                    </p>

                                    <p className='text-xs text-subtext'>
                                        {new Date(history.updatedAt).toLocaleDateString()}
                                    </p>

                                </div>

                            </button>

                            {onRename && <button
                                disabled={loading}
                                onClick={() => onRename(history)}
                                aria-label='Rename conversation'
                                className='p-2 text-subtext hover:text-main disabled:opacity-40'
                            >
                                <LuPencil />
                            </button>}
                            <button
                                disabled={loading}
                                onClick={() => onDelete(history.id)}
                                aria-label='Delete conversation'
                                className='p-2 text-subtext hover:text-red-500 cursor-pointer disabled:opacity-40'
                            >
                                <LuTrash2 />
                            </button>

                        </div>

                    ))}

                </div>

                <p className='text-xs text-subtext'>
                    {onRename ? 'Your conversations are saved to your account.' : 'Sign in to save your conversations.'}
                </p>

            </aside>

        </div>
    )
}
