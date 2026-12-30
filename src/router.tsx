import { createBrowserRouter } from 'react-router'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import ArchivePage from './pages/ArchivePage'
import DevotionalPage from './pages/DevotionalPage'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import AdminPage from './pages/admin/AdminPage'
import EditDevotionalPage from './pages/admin/EditDevotionalPage'
import LoginPage from './pages/admin/LoginPage'
import NewDevotionalPage from './pages/admin/NewDevotionalPage'

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/devotional/:date', element: <DevotionalPage /> },
      { path: '/archive', element: <ArchivePage /> },
      { path: '/admin/login', element: <LoginPage /> },
      {
        path: '/admin',
        element: <RequireAuth />,
        children: [
          { index: true, element: <AdminPage /> },
          { path: 'new', element: <NewDevotionalPage /> },
          { path: 'edit/:id', element: <EditDevotionalPage /> },
          // Phase 6 adds /admin/bulk here.
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
