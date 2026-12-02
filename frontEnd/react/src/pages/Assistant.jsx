import { lazy, Suspense, useState, useRef, useEffect } from 'react'

import { useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useChat } from '../contexts/ChatContext'

import ChatArea from '../components/chatBot/ChatArea'
import ChatInput from '../components/chatBot/ChatInput'
import ChatHistory from '../components/chatBot/ChatHistory'
import { facilityTypes, findNearbyHealthcare, validCoordinates } from '../components/nearbyHealthCares/findNearbyHealthcare'

const LocationPicker = lazy(() => import('../components/nearbyHealthCares/LocationPicker'))

const MAX_ATTACHMENTS = 4
const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024

const IMAGE_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp'
]

const IMAGE_EXTENSIONS = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp'
}
const DOCUMENT_EXTENSIONS = new Set(['pdf', 'docx', 'xlsx', 'pptx', 'txt', 'md', 'csv', 'tsv', 'json'])

function requestConversation(conversation) {
    let remainingAttachments = MAX_ATTACHMENTS
    return conversation.slice(-20).reverse().map(message => ({
        ...message,
        content: message.content.map(block => {
            if (block.type === 'map' && block.data?.source === 'nearby-healthcare') {
                return { type: 'text', data: '[Location map omitted from this request]' }
            }
            if (message.role !== 'user' || !['image', 'file'].includes(block.type) ||
                typeof block.data?.src !== 'string' || !block.data.src.startsWith('data:')) return block
            if (remainingAttachments > 0) {
                remainingAttachments--
                return block
            }
            return { type: 'text', data: '[Earlier attachment omitted from this request]' }
        })
    })).reverse()
}

function createId() {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()

    // randomUUID requires HTTPS, but getRandomValues also works on LAN HTTP.
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    bytes[6] = (bytes[6] & 0x0f) | 0x40
    bytes[8] = (bytes[8] & 0x3f) | 0x80
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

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
        await reader.cancel().catch(() => { })
        reader.releaseLock()
    }
}


export default function Assistant() {

    const { loggedIn, error: authError } = useAuth()
    const { state } = useLocation()
    const {
        chats: histories, setChats: setHistories, messages: conversation, setMessages: setConversation,
        activeChatId: activeId, setActiveChatId: setActiveId, sending: loading, setSending: setLoading,
        loading: historyLoading, historyError, createChat, getChats, openChat, sendMessage: requestMessage,
        renameChat, deleteChat
    } = useChat()
    const [message, setMessage] = useState('')
    const [status, setStatus] = useState('')
    const [error, setError] = useState('')
    const [locationRequest, setLocationRequest] = useState(null)

    const [attachments, setAttachments] = useState([])

    const [openHistory, setOpenHistory] = useState(false)

    const abortRef = useRef(null)
    const attachmentRef = useRef([])
    const retryRef = useRef(null)
    const historyRequestRef = useRef(null)



    useEffect(() => {

        return () => {

            const controller = abortRef.current
            abortRef.current = null
            controller?.abort()
            if (controller) setLoading(false)
            historyRequestRef.current?.abort()

            attachmentRef.current.forEach(item => {
                if (item.preview) URL.revokeObjectURL(item.preview)
            })

        }

    }, [setLoading])


    const updateAttachments = items => {

        attachmentRef.current = items

        setAttachments(items)

    }


    const addAttachments = files => {

        if (abortRef.current) return

        setError('')

        const updated = [...attachmentRef.current]

        for (const file of files) {

            if (updated.length >= MAX_ATTACHMENTS) {

                setError(`You can attach up to ${MAX_ATTACHMENTS} files.`)

                break

            }

            if (file.size > MAX_ATTACHMENT_SIZE) {

                setError('Each attachment must be 5 MB or smaller.')

                continue

            }

            const extension = /\.([a-z0-9]+)$/i.exec(file.name)?.[1].toLowerCase()
            const imageType = IMAGE_TYPES.includes(file.type) ? file.type
                : Object.hasOwn(IMAGE_EXTENSIONS, extension) ? IMAGE_EXTENSIONS[extension] : null
            if (!file.size || (!imageType && !DOCUMENT_EXTENSIONS.has(extension))) {
                setError('Choose a nonempty JPEG, PNG, WebP, PDF, DOCX, XLSX, PPTX, TXT, MD, CSV, TSV, or JSON file.')
                continue
            }

            updated.push({
                id: createId(),
                file,
                imageType,
                preview: imageType ? URL.createObjectURL(file) : null
            })

        }

        updateAttachments(updated)

    }


    const removeAttachment = id => {

        if (abortRef.current) return

        const attachment = attachmentRef.current.find(
            item => item.id === id
        )

        if (attachment?.preview) {

            URL.revokeObjectURL(attachment.preview)

        }

        updateAttachments(
            attachmentRef.current.filter(item => item.id !== id)
        )

    }


    const clearAttachments = () => {

        attachmentRef.current.forEach(item => {
            if (item.preview) URL.revokeObjectURL(item.preview)
        })

        updateAttachments([])

    }


    // Convert an attachment to a data URL for the chat JSON payload
    const fileToBase64 = file => {

        return new Promise((resolve, reject) => {

            const reader = new FileReader()

            reader.onload = () => resolve(reader.result)

            reader.onerror = () => reject(
                new Error(`Unable to read ${file.name}.`)
            )

            reader.readAsDataURL(file)

        })

    }


    const saveHistory = (id, messages) => {
        if (loggedIn) return

        const firstUserMessage = messages.find(item => item.role === 'user')
        const firstText = firstUserMessage?.content.find(item => item.type === 'text')
        const title = firstText?.data
            || firstUserMessage?.content.find(item => item.type === 'file')?.data?.name
            || 'Attachment conversation'


        // Keep attachment bytes out of browser history.
        const safeMessages = messages.map(item => ({

            ...item,

            content: item.content.map(content => {
                if (content.type === 'map' && content.data?.source === 'nearby-healthcare') {
                    return { type: 'text', data: '[Location map was not saved]' }
                }

                if (
                    (content.type === 'image' || content.type === 'file') &&
                    typeof content.data?.src === 'string' &&
                    content.data.src.startsWith('data:')
                ) {

                    return {
                        type: 'text',
                        data: content.type === 'file'
                            ? `[Attachment not stored: ${content.data.name || 'file'}]`
                            : '[Image attachment not stored]'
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


    const newChat = () => {

        if (abortRef.current) return

        historyRequestRef.current?.abort()
        createChat()
        retryRef.current = null
        setMessage('')
        setStatus('')
        setError('')
        setOpenHistory(false)

        clearAttachments()

    }


    const selectHistory = async id => {
        if (abortRef.current) return
        historyRequestRef.current?.abort()
        const controller = new AbortController()
        historyRequestRef.current = controller
        try {
            await openChat(id, controller.signal)
            if (controller.signal.aborted) return
            retryRef.current = null
            setMessage('')
            setError('')
            setStatus('')
            setOpenHistory(false)
            clearAttachments()
        } catch (error) {
            if (!controller.signal.aborted) setError(error.message)
        } finally {
            if (historyRequestRef.current === controller) historyRequestRef.current = null
        }
    }

    const deleteHistory = async id => {
        if (abortRef.current || !window.confirm('Delete this conversation?')) return
        historyRequestRef.current?.abort()
        try {
            await deleteChat(id)
            if (activeId === id) newChat()
        } catch (error) {
            setError(error.message)
        }
    }

    const renameHistory = async history => {
        const title = window.prompt('Conversation title', history.title)?.trim()
        if (!title || title === history.title) return
        try {
            await renameChat(history.id, title)
        } catch (error) {
            setError(error.message)
        }
    }


    async function sendMessage() {
        const text = message.trim()
        if (abortRef.current || (!text && !attachmentRef.current.length)) return
        historyRequestRef.current?.abort()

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
            let pending = retryRef.current
            if (!pending || pending.activeId !== activeId || pending.text !== text || pending.attachments !== attachmentRef.current) {
                pending = { activeId, text, attachments: attachmentRef.current, chatId: activeId || createId(), messageId: createId() }
                retryRef.current = pending
            }
            chatId = pending.chatId
            const assistantId = createId()
            const content = text ? [{ type: 'text', data: text }] : []

            for (const { file, imageType } of attachmentRef.current) {
                const mimeType = imageType || file.type || 'application/octet-stream'
                const src = await fileToBase64(file)
                controller.signal.throwIfAborted()
                const attachment = imageType
                    ? { type: 'image', data: { src: src.replace(/^data:[^,]*,/, `data:${imageType};base64,`), alt: file.name, mimeType } }
                    : { type: 'file', data: { src, name: file.name, mimeType, size: file.size } }
                content.push(attachment)
            }

            const history = [...conversation, { id: pending.messageId, role: 'user', content }]
            pendingConversation = history
            setConversation(history)
            setStatus('Connecting...')

            let response
            try {
                response = await requestMessage({
                    conversationId: chatId,
                    messageId: pending.messageId,
                    continueChat: Boolean(activeId),
                    conversation: requestConversation(history)
                }, controller.signal)
            } catch (error) {
                controller.signal.throwIfAborted()
                if (!(error instanceof TypeError)) throw error
                console.error('Assistant connection error:', error)

                throw new Error(
                    'Could not reach the Assistant server.'
                )
            }

            if (response.status === 404) {
                await response.body?.cancel()
                throw new Error('The configured server does not provide POST /api/v1/assistant/chat.')
            }
            if (import.meta.env.DEV && response.status === 502) {
                await response.body?.cancel()
                throw new Error('Could not reach the local Assistant server. Start Node on port 5000 and try again.')
            }
            if (response.status === 413) {
                await response.body?.cancel()
                throw new Error('The conversation exceeds the server upload limit. Try a smaller file or start a new chat.')
            }
            if (!response.ok) {
                const data = await response.json().catch(() => null)
                throw new Error(data?.error || data?.message || `The Assistant server returned HTTP ${response.status}.`)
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
                    // Merge consecutive deltas without modifying earlier state snapshots.
                    const markdown = previousWasDelta ? reply.at(-1).data + data : data
                    const previousBlocks = previousWasDelta ? reply.slice(0, -1) : reply
                    reply = [...previousBlocks, { type: 'markdown', data: markdown }]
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
                if (pendingConversation && reply.length && (!loggedIn || receivedDone)) {
                    retryRef.current = null
                    setActiveId(chatId)
                    setMessage('')
                    clearAttachments()
                    saveHistory(chatId, pendingConversation)
                } else if (pendingConversation) {
                    setConversation(conversation)
                }
                if (loggedIn && pendingConversation && !controller.signal.aborted) {
                    getChats().catch(error => setError(error.message))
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

    async function showNearbyHealthcare(request, selectedPosition) {
        const { action, category, radiusKm } = request
        if (action !== 'nearby_healthcares' || abortRef.current) return
        if (!['location', 'all', ...facilityTypes].includes(category) ||
            !Number.isInteger(radiusKm) || radiusKm < 1 || radiusKm > 10) return

        if (!selectedPosition && (!window.isSecureContext || !navigator.geolocation)) {
            setError('')
            setLocationRequest(request)
            return
        }

        const controller = new AbortController()
        abortRef.current = controller
        setLoading(true)
        setError('')
        setStatus(selectedPosition ? 'Preparing the map...' : 'Getting your location...')

        let mapConversation
        try {
            const coords = selectedPosition || await new Promise((resolve, reject) => {
                controller.signal.addEventListener('abort', () => reject(controller.signal.reason), { once: true })
                navigator.geolocation.getCurrentPosition(
                    ({ coords: position }) => resolve({ lat: position.latitude, lng: position.longitude }),
                    reject,
                    { timeout: 15000, maximumAge: 60000 }
                )
            })
            controller.signal.throwIfAborted()
            if (!validCoordinates(coords.lat, coords.lng)) throw new Error('Your browser returned an invalid location.')

            const locationLabel = selectedPosition ? 'Selected location' : 'Your location'
            const points = [{ ...coords, title: locationLabel, origin: true }]
            const mapId = createId()
            function showMap(summary, mapPoints) {
                mapConversation = [...conversation, {
                    id: mapId,
                    role: 'assistant',
                    content: [
                        { type: 'text', data: summary },
                        { type: 'map', data: { source: 'nearby-healthcare', points: mapPoints } }
                    ]
                }]
                setConversation(mapConversation)
            }

            let summary = `${locationLabel} is marked on the map.`
            if (category !== 'location') {
                showMap(summary, points)
                setStatus('Looking up nearby healthcare...')
                try {
                    let searchedRadius = radiusKm
                    let places = await findNearbyHealthcare(coords, searchedRadius * 1000, controller.signal, category)
                    if (!places.length && request.expandIfEmpty && category === 'clinic' && searchedRadius === 1) {
                        searchedRadius = 3
                        setStatus('No clinics within 1 km. Searching within 3 km...')
                        places = await findNearbyHealthcare(coords, searchedRadius * 1000, controller.signal, category)
                    }
                    const visiblePlaces = places.slice(0, 12)
                    const facilityPoints = visiblePlaces.map(({ lat, lng, name }) => ({ lat, lng, title: name }))
                    summary = places.length
                        ? `Showing ${visiblePlaces.length} of ${places.length} mapped facilities within the ${searchedRadius} km search area.`
                        : `No matching facilities were found in the ${searchedRadius} km search area. ${locationLabel} is marked on the map.`
                    controller.signal.throwIfAborted()
                    showMap(summary, [...points, ...facilityPoints])
                } catch {
                    controller.signal.throwIfAborted()
                    showMap(`${locationLabel} is marked on the map. The facility lookup is unavailable right now.`, points)
                }
            } else {
                showMap(summary, points)
            }
            controller.signal.throwIfAborted()
        } catch (failure) {
            if (!controller.signal.aborted) {
                if (!selectedPosition) {
                    setError(failure.code === 1
                        ? 'Location access was denied. Choose a point on the map instead.'
                        : 'Could not get your location. Choose a point on the map instead.')
                    setLocationRequest(request)
                } else {
                    setError('Could not show the selected location. Please try again.')
                }
            }
        } finally {
            if (abortRef.current === controller) {
                if (activeId && mapConversation) saveHistory(activeId, mapConversation)
                abortRef.current = null
                setLoading(false)
                setStatus('')
            }
        }
    }


    return (
        <main className='flex flex-col flex-1 min-h-0 overflow-hidden px-2'>
            {state?.accountMessage && <p role='status' className='px-2 text-sm text-main'>{state.accountMessage}</p>}
            <p className='px-2 text-xs text-subtext'>
                {loggedIn ? 'Your conversations and attachments are saved to your account.' : 'Sign in to save your conversations.'}
            </p>

            <ChatArea
                conversation={conversation}
                loading={loading}
                status={status}
                error={error || historyError || authError}
                onAction={showNearbyHealthcare}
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
                onFindClinics={() => void showNearbyHealthcare({ action: 'nearby_healthcares', category: 'clinic', radiusKm: 1, expandIfEmpty: true })}
                activeId={activeId}
            />

            {locationRequest && (
                <Suspense fallback={<p role='status' className='p-2 text-sm text-subtext'>Loading the location picker...</p>}>
                    <LocationPicker
                        onClose={() => setLocationRequest(null)}
                        onConfirm={position => {
                            setLocationRequest(null)
                            void showNearbyHealthcare(locationRequest, position)
                        }}
                    />
                </Suspense>
            )}

            {openHistory && (

                <ChatHistory
                    histories={histories}
                    activeId={activeId}
                    onSelect={selectHistory}
                    onDelete={deleteHistory}
                    onRename={loggedIn ? renameHistory : undefined}
                    onNewChat={newChat}
                    onClose={() => setOpenHistory(false)}
                    loading={loading || historyLoading}
                />

            )}

        </main>
    )
}
