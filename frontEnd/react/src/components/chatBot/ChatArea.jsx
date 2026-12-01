import { useRef, useEffect } from 'react'

import ChatBot from './ChatBot'
import Welcome from './Welcome'

export default function ChatArea({
    conversation,
    loading,
    status,
    error,
    onAction
}) {

    const conversationRef = useRef(null)

    useEffect(() => {

        const element = conversationRef.current

        if (element) {
            element.scrollTop = element.scrollHeight
        }

    }, [conversation, loading, status, error])


    return (
        <div
            ref={conversationRef}
            className='flex-1 min-h-0 overflow-y-auto'
        >

            <div className='container mx-auto p-2 pb-6'>

                {conversation.length || loading ? (

                    <ChatBot
                        conversation={conversation}
                        loading={loading}
                        status={status}
                        onAction={onAction}
                    />

                ) : (

                    <Welcome />

                )}

                {error && (

                    <div
                        role='alert'
                        className='border border-red-500/30 bg-red-500/10 text-red-500 rounded-lg p-3 my-3 text-sm'
                    >
                        {error}
                    </div>

                )}

            </div>

        </div>
    )
}
