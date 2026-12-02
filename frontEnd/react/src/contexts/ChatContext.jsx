import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apiRequest, readApiResponse, useAuth } from './AuthContext'

const ChatContext = createContext(null)

export function ChatProvider({ children }) {
    const { user, loggedIn, endSession } = useAuth()
    const [chats, setChats] = useState([])
    const [messages, setMessages] = useState([])
    const [activeChatId, setActiveChatId] = useState(null)
    const [loading, setLoading] = useState(loggedIn)
    const [sending, setSending] = useState(false)
    const [historyError, setHistoryError] = useState('')

    const privateRequest = useCallback(async (path, options) => {
        const response = await apiRequest(path, options)
        if (response.status === 401) endSession(user?.id)
        return readApiResponse(response)
    }, [endSession, user?.id])

    const getChats = useCallback(async signal => {
        if (!loggedIn) return
        const list = await privateRequest('/chats', { signal })
        if (!signal?.aborted) setChats(list)
    }, [loggedIn, privateRequest])

    useEffect(() => {
        if (!loggedIn) return
        const controller = new AbortController()
        privateRequest('/chats', { signal: controller.signal })
            .then(list => {
                if (!controller.signal.aborted) setChats(list)
            })
            .catch(error => {
                if (!controller.signal.aborted) setHistoryError(error.message)
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false)
            })
        return () => controller.abort()
    }, [privateRequest, loggedIn])

    function createChat() {
        setActiveChatId(null)
        setMessages([])
    }

    async function openChat(id, signal) {
        const chat = loggedIn
            ? await privateRequest(`/chats/${encodeURIComponent(id)}`, { signal })
            : chats.find(item => item.id === id)
        if (chat && !signal?.aborted) {
            setActiveChatId(id)
            setMessages(chat.conversation)
        }
    }

    async function sendMessage(body, signal) {
        const response = await apiRequest('/assistant/chat', {
            method: 'POST', body: { ...body, saveToAccount: loggedIn }, signal,
            credentials: loggedIn ? 'include' : 'omit',
            headers: { Accept: 'application/x-ndjson' }
        })
        if (loggedIn && response.status === 401) endSession(user?.id)
        if (loggedIn && response.ok && response.headers.get('X-Conversation-Id') !== body.conversationId) {
            await response.body?.cancel()
            throw new Error('The Assistant server did not confirm chat storage. Check that the updated backend is deployed.')
        }
        return response
    }

    async function renameChat(id, title) {
        const chat = await privateRequest(`/chats/${encodeURIComponent(id)}`, { method: 'PATCH', body: { title } })
        setChats(previous => [chat, ...previous.filter(item => item.id !== id)])
    }

    async function deleteChat(id) {
        if (loggedIn) await privateRequest(`/chats/${encodeURIComponent(id)}`, { method: 'DELETE' })
        setChats(previous => previous.filter(item => item.id !== id))
        if (activeChatId === id) createChat()
    }

    return <ChatContext.Provider value={{
        chats, setChats, messages, setMessages, activeChatId, setActiveChatId, loading, sending, setSending,
        historyError, createChat, getChats, openChat, sendMessage, renameChat, deleteChat
    }}>{children}</ChatContext.Provider>
}

export function useChat() {
    return useContext(ChatContext)
}
