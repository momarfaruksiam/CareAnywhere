import { Outlet, useLocation } from 'react-router-dom'
import Header from '../components/Header'

export default function Layout() {
    const location = useLocation()
    const outletKey = location.state?.newChat ? location.key : undefined

    return (
        <div className='h-dvh flex flex-col justify-between'>
            <Header />
            <Outlet key={outletKey} />
        </div>
    )
}
