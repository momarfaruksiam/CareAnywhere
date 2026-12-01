import { createBrowserRouter } from "react-router-dom";
import Layout from "../layouts/Layout";
import Assistant from "../pages/Assistant";

const routers = createBrowserRouter([{
    path: '/',
    element: <Layout />,
    children: [
        {
            index: true,
            element: <Assistant />
        },
        {
            path: '/nearby-healthcares',
            lazy: async () => ({ Component: (await import("../pages/NearbyHealthCares")).default })
        }
    ]
}])

export default routers
