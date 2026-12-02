import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const AuthContext = createContext(null)

export async function apiRequest(path, options = {}) {
    const origin = import.meta.env.DEV ? '' : import.meta.env.VITE_SERVER_URL?.trim().replace(/\/+$/, '')
    if (origin === undefined || (!import.meta.env.DEV && !origin)) {
        throw new Error('Set VITE_SERVER_URL to the backend URL.')
    }
    const { body, headers, credentials = 'include', ...request } = options
    const response = await fetch(`${origin}/api/v1${path}`, {
        ...request,
        credentials,
        headers: body === undefined ? headers : { 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body)
    })
    return response
}

export async function readApiResponse(response) {
    const payload = await response.json().catch(() => null)
    if (!response.ok || !payload?.success) {
        const error = new Error(payload?.message || payload?.error || 'The server request failed.')
        error.status = response.status
        throw error
    }
    return payload.data
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const endSession = useCallback(userId => {
        setUser(current => current?.id === userId ? null : current)
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        apiRequest('/auth/user', { signal: controller.signal })
            .then(readApiResponse)
            .then(setUser)
            .catch(error => {
                if (!controller.signal.aborted && error.status !== 401) setError('Could not restore your session.')
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false)
            })
        return () => controller.abort()
    }, [])

    const value = useMemo(() => {
        async function authenticate(path, body) {
            await readApiResponse(await apiRequest(path, { method: 'POST', body }))
            const response = await apiRequest('/auth/user')
            if (response.status === 401) {
                throw new Error('The browser blocked the session cookie. Allow site cookies and sign in again.')
            }
            const data = await readApiResponse(response)
            setUser(data)
            setError('')
        }
        return {
            user, loggedIn: Boolean(user), loading, error, endSession,
            signIn: body => authenticate('/auth/sign-in', body),
            signUp: body => authenticate('/auth/sign-up', body),
            async signOut() {
                await readApiResponse(await apiRequest('/auth/sign-out', { method: 'POST', body: {} }))
                endSession(user?.id)
            }
        }
    }, [user, loading, error, endSession])

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
    return useContext(AuthContext)
}
