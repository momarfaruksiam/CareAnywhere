import { useState, useRef, useEffect } from 'react'

import ChatArea from '../components/chatBot/ChatArea'
import ChatInput from '../components/chatBot/ChatInput'
import ChatHistory from '../components/chatBot/ChatHistory'

const HISTORY_KEY = 'careanywhere-chat-history'

const MAX_IMAGES = 4
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

const IMAGE_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp'
]

async function* readChatEvents(response) {
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    try {
        while (true) {
            const { done, value } = await reader.read()
            buffer += done ? decoder.decode() : decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop()
            if (done) lines.push(buffer)

            for (const line of lines) {
                if (!line.trim()) continue
                let event
                try {
                    event = JSON.parse(line)
                } catch {
                    throw new Error('The server returned an invalid chat event.')
                }
                if (!event || typeof event.type !== 'string') {
                    throw new Error('The server returned an invalid chat event.')
                }
                yield event
            }
            if (done) return
        }
    } finally {
        await reader.cancel().catch(() => {})
        reader.releaseLock()
    }
}


export default function Assistant() {

    const [conversation, setConversation] = useState([])
    const [message, setMessage] = useState('')
    const [loading, setLoading] = useState(false)
    const [status, setStatus] = useState('')
    const [error, setError] = useState('')

    const [attachments, setAttachments] = useState([])

    const [openHistory, setOpenHistory] = useState(false)
    const [activeId, setActiveId] = useState(null)

    const [histories, setHistories] = useState(() => {

        try {

            const saved = JSON.parse(
                sessionStorage.getItem(HISTORY_KEY) || '[]'
            )

            return Array.isArray(saved) ? saved : []

        } catch {

            return []

        }

    })


    const abortRef = useRef(null)
    const attachmentRef = useRef([])


    // Save history in browser session
    useEffect(() => {

        try {

            sessionStorage.setItem(
                HISTORY_KEY,
                JSON.stringify(histories)
            )

        } catch {

            // Keep history in React state

        }

    }, [histories])


    // Cleanup
    useEffect(() => {

        return () => {

            const controller = abortRef.current
            abortRef.current = null
            controller?.abort()

            attachmentRef.current.forEach(item =>
                URL.revokeObjectURL(item.preview)
            )

        }

    }, [])


    // Update attachments
    const updateAttachments = items => {

        attachmentRef.current = items

        setAttachments(items)

    }


    // Add attachments
    const addAttachments = files => {

        if (abortRef.current) return

        setError('')

        const updated = [...attachmentRef.current]

        for (const file of files) {

            if (updated.length >= MAX_IMAGES) {

                setError('Maximum 4 images allowed.')

                break

            }

            if (!IMAGE_TYPES.includes(file.type)) {

                setError('Only JPEG, PNG and WebP are supported.')

                continue

            }

            if (file.size > MAX_IMAGE_SIZE) {

                setError('Each image must not exceed 5 MB.')

                continue

            }

            updated.push({
                id: crypto.randomUUID(),
                file,
                preview: URL.createObjectURL(file)
            })

        }

        updateAttachments(updated)

    }


    // Remove attachment
    const removeAttachment = id => {

        if (abortRef.current) return

        const attachment = attachmentRef.current.find(
            item => item.id === id
        )

        if (attachment) {

            URL.revokeObjectURL(attachment.preview)

        }

        updateAttachments(
            attachmentRef.current.filter(item => item.id !== id)
        )

    }


    // Clear attachments
    const clearAttachments = () => {

        attachmentRef.current.forEach(item =>
            URL.revokeObjectURL(item.preview)
        )

        updateAttachments([])

    }


    // Convert image to Base64
    const fileToBase64 = file => {

        return new Promise((resolve, reject) => {

            const reader = new FileReader()

            reader.onload = () => resolve(reader.result)

            reader.onerror = () => reject(
                new Error('Unable to read image.')
            )

            reader.readAsDataURL(file)

        })

    }


    // Save conversation
    const saveHistory = (id, messages) => {

        const firstMessage = messages.find(
            item => item.role === 'user'
        )

        const title = firstMessage?.content.find(
            item => item.type === 'text'
        )?.data || 'Image conversation'


        const safeMessages = messages.map(item => ({

            ...item,

            content: item.content.map(content => {

                if (
                    content.type === 'image' &&
                    typeof content.data?.src === 'string' &&
                    content.data.src.startsWith('data:')
                ) {

                    return {
                        type: 'text',
                        data: '[Image attachment not stored]'
                    }

                }

                return content

            })

        }))


        setHistories(prev => [

            {
                id,
                title: title.slice(0, 60),
                updatedAt: new Date().toISOString(),
                conversation: safeMessages
            },

            ...prev.filter(item => item.id !== id)

        ].slice(0, 30))

    }


    // New conversation
    const newChat = () => {

        if (abortRef.current) return

        setConversation([])
        setMessage('')
        setActiveId(null)
        setStatus('')
        setError('')
        setOpenHistory(false)

        clearAttachments()

    }


    // Select history
    const selectHistory = id => {

        if (abortRef.current) return

        const history = histories.find(item => item.id === id)

        if (!history) return

        setConversation(history.conversation)
        setActiveId(id)
        setMessage('')
        setError('')
        setStatus('')
        setOpenHistory(false)

        clearAttachments()

    }


    // Delete history
    const deleteHistory = id => {

        if (abortRef.current) return

        setHistories(prev =>
            prev.filter(item => item.id !== id)
        )

        if (activeId === id) newChat()

    }


    async function sendMessage() {
        const text = message.trim()
        if (abortRef.current || (!text && !attachmentRef.current.length)) return

        const serverUrl = import.meta.env.VITE_SERVER_URL?.trim().replace(/\/+$/, '')
        if (!serverUrl) {
            setError('Set VITE_SERVER_URL to the backend URL to send Assistant messages.')
            return
        }

        const controller = new AbortController()
        abortRef.current = controller
        setLoading(true)
        setError('')
        setStatus('Preparing request...')

        let chatId
        let pendingConversation
        let reply = []
        let receivedDone = false
        let previousWasDelta = false

        try {
            chatId = activeId || crypto.randomUUID()
            const assistantId = crypto.randomUUID()
            const content = text ? [{ type: 'text', data: text }] : []

            for (const attachment of attachmentRef.current) {
                const src = await fileToBase64(attachment.file)
                controller.signal.throwIfAborted()
                content.push({
                    type: 'image',
                    data: { src, alt: attachment.file.name, mimeType: attachment.file.type }
                })
            }

            const history = [...conversation, { id: crypto.randomUUID(), role: 'user', content }]
            pendingConversation = history
            setConversation(history)
            setStatus('Connecting...')

            let response
            try {
                response = await fetch(`${serverUrl}/assistant/chat`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
                    credentials: 'include',
                    body: JSON.stringify({ conversationId: chatId, conversation: history }),
                    signal: controller.signal
                })
            } catch {
                controller.signal.throwIfAborted()
                throw new Error('Could not reach the Assistant server. Check that it is running and allows requests from this site.')
            }

            if (response.status === 404) {
                await response.body?.cancel()
                throw new Error('The configured server does not provide POST /assistant/chat.')
            }
            if (!response.ok) {
                const data = await response.json().catch(() => null)
                throw new Error(typeof data?.error === 'string' ? data.error : `The Assistant server returned HTTP ${response.status}.`)
            }

            const contentType = response.headers.get('content-type')?.toLowerCase() || ''
            if (!response.body || /text\/html|application\/json\b/.test(contentType)) {
                await response.body?.cancel()
                throw new Error('Expected a streaming chat response. Check the Assistant backend URL and route.')
            }

            for await (const { type, data } of readChatEvents(response)) {
                controller.signal.throwIfAborted()

                if (type === 'done') {
                    receivedDone = true
                    break
                }
                if (type === 'error') {
                    throw new Error(typeof data === 'string' && data ? data : 'AI generation failed.')
                }
                if (type === 'status') {
                    setStatus(typeof data === 'string' ? data : '')
                    continue
                }
                if (type === 'delta' && typeof data === 'string' && data) {
                    reply = previousWasDelta
                        ? [...reply.slice(0, -1), { type: 'markdown', data: reply.at(-1).data + data }]
                        : [...reply, { type: 'markdown', data }]
                    previousWasDelta = true
                } else if (type === 'component' && typeof data?.type === 'string') {
                    reply = [...reply, data]
                    previousWasDelta = false
                } else {
                    continue
                }

                setStatus('')
                pendingConversation = [...history, { id: assistantId, role: 'assistant', content: reply }]
                setConversation(pendingConversation)
            }

            if (!receivedDone) throw new Error('The AI response was interrupted.')
            if (!reply.length) throw new Error('The Assistant returned an empty reply.')
        } catch (failure) {
            if (!controller.signal.aborted) setError(failure.message)
        } finally {
            if (abortRef.current === controller) {
                if (pendingConversation && reply.length) {
                    setActiveId(chatId)
                    setMessage('')
                    clearAttachments()
                    saveHistory(chatId, pendingConversation)
                } else if (pendingConversation) {
                    setConversation(conversation)
                }

                abortRef.current = null
                setLoading(false)
                setStatus('')
            }
        }
    }

    const stopGeneration = () => {

        abortRef.current?.abort()

    }


    return (
        <main className='flex flex-col flex-1 min-h-0 overflow-hidden px-2'>

            <ChatArea
                conversation={conversation}
                loading={loading}
                status={status}
                error={error}
            />


            <ChatInput
                message={message}
                setMessage={setMessage}
                attachments={attachments}
                addAttachments={addAttachments}
                removeAttachment={removeAttachment}
                loading={loading}
                sendMessage={sendMessage}
                stopGeneration={stopGeneration}
                setError={setError}
                setOpenHistory={setOpenHistory}
                activeId={activeId}
            />


            {openHistory && (

                <ChatHistory
                    histories={histories}
                    activeId={activeId}
                    onSelect={selectHistory}
                    onDelete={deleteHistory}
                    onNewChat={newChat}
                    onClose={() => setOpenHistory(false)}
                    loading={loading}
                />

            )}

        </main>
    )
}
