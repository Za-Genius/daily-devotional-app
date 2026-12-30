import { createBrowserRouter } from 'react-router'
import Layout from './components/Layout'
import ArchivePage from './pages/ArchivePage'
import DevotionalPage from './pages/DevotionalPage'
import Home from './pages/Home'
import NotFound from './pages/NotFound'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/devotional/:date', element: <DevotionalPage /> },
      { path: '/archive', element: <ArchivePage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])
