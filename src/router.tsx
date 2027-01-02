import { createBrowserRouter, type RouteObject } from 'react-router'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import AboutPage from './pages/AboutPage'
import ArchivePage from './pages/ArchivePage'
import DevotionalPage from './pages/DevotionalPage'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import AdminPage from './pages/admin/AdminPage'
import BulkEntryPage from './pages/admin/BulkEntryPage'
import EditDevotionalPage from './pages/admin/EditDevotionalPage'
import LoginPage from './pages/admin/LoginPage'
import NewDevotionalPage from './pages/admin/NewDevotionalPage'
import PreviewPage from './pages/admin/PreviewPage'

// Exported so tests can build a memory router from the very same
// table the browser router uses — the wiring is then under test too.
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/devotional/:date', element: <DevotionalPage /> },
      { path: '/archive', element: <ArchivePage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/admin/login', element: <LoginPage /> },
      {
        path: '/admin',
        element: <RequireAuth />,
        children: [
          { index: true, element: <AdminPage /> },
          { path: 'new', element: <NewDevotionalPage /> },
          { path: 'bulk', element: <BulkEntryPage /> },
          { path: 'preview', element: <PreviewPage /> },
          { path: 'edit/:id', element: <EditDevotionalPage /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
