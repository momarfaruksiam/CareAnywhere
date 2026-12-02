import { RouterProvider } from 'react-router-dom'

import routers from './routers/routers'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ChatProvider } from './contexts/ChatContext'

function AccountApp() {
  const { user, loading } = useAuth()
  if (loading) return <p role='status' className='p-4 text-subtext'>Checking your session…</p>
  return <ChatProvider key={user?.id ?? 'guest'}><RouterProvider router={routers} /></ChatProvider>
}

export default function App() {
  return <AuthProvider><AccountApp /></AuthProvider>
}
