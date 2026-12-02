import { createBrowserRouter } from "react-router-dom";
import Layout from "../layouts/Layout";
import Assistant from "../pages/Assistant";
import SignIn from '../components/auth/SignIn'
import SignUp from '../components/auth/SignUp'

const routers = createBrowserRouter([{
    path: '/',
    element: <Layout />,
    children: [
        {
            index: true,
            element: <Assistant />
        },
        { path: '/sign-in', element: <SignIn /> },
        { path: '/sign-up', element: <SignUp /> },
        {
            path: '/nearby-healthcares',
            lazy: async () => ({ Component: (await import("../pages/NearbyHealthCares")).default })
        }
    ]
}])

export default routers
