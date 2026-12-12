import type { ReactNode } from 'react'
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router'
import { PrefsProvider, Toast } from '@s4s/ui'
import { RequireMember, SessionProvider } from '@/lib/session'
import { Login } from '@/screens/Login'
import { Story } from '@/screens/Story'
import { Today } from '@/screens/Today'
import { WorkLayout } from '@/screens/work/WorkLayout'
import { Processing } from '@/screens/work/Processing'
import { Quality } from '@/screens/work/Quality'
import { Earnings } from '@/screens/work/Earnings'
import { Loan } from '@/screens/Loan'
import { Team } from '@/screens/Team'
import { Learn } from '@/screens/Learn'
import { ReelScreen } from '@/screens/Reel'
import { ModulePlayer } from '@/screens/ModulePlayer'
import { Help } from '@/screens/Help'
import { Maintenance } from '@/screens/Maintenance'
import { Complain } from '@/screens/Complain'
import { Assets } from '@/screens/Assets'
import { Audits } from '@/screens/Audits'
import { AuditReport } from '@/screens/AuditReport'
import { Complaints } from '@/screens/Complaints'
import { Report } from '@/screens/Report'
import { TicketScreen } from '@/screens/Ticket'
import { MyApplication } from '@/screens/Application'
import { Profile } from '@/screens/Profile'

const guard = (el: ReactNode) => <RequireMember>{el}</RequireMember>

const router = createBrowserRouter([
  {
    element: <div className="app"><Outlet /><Toast /></div>,
    children: [
      { path: '/login', element: <Login /> },
      { path: '/story', element: guard(<Story />) },
      { path: '/', element: guard(<Today />) },
      {
        path: '/work', element: guard(<WorkLayout />),
        children: [
          { index: true, element: <Navigate to="/work/processing" replace /> },
          { path: 'processing', element: <Processing /> },
          { path: 'quality', element: <Quality /> },
          { path: 'earnings', element: <Earnings /> },
        ],
      },
      { path: '/loan', element: guard(<Loan />) },
      { path: '/loan/assets', element: guard(<Assets />) },
      { path: '/loan/audits', element: guard(<Audits />) },
      { path: '/loan/audits/:month', element: guard(<AuditReport />) },
      { path: '/team', element: guard(<Team />) },
      { path: '/learn', element: guard(<Learn />) },
      { path: '/reel/:reelId', element: guard(<ReelScreen />) },
      { path: '/learn/module/:moduleId', element: guard(<ModulePlayer />) },
      { path: '/help', element: guard(<Help />) },
      { path: '/help/maintenance', element: guard(<Maintenance />) },
      { path: '/help/raise', element: <Navigate to="/help/maintenance" replace /> },
      { path: '/help/complaint', element: guard(<Complain />) },
      { path: '/help/complaints', element: guard(<Complaints />) },
      { path: '/help/report', element: guard(<Report />) },
      { path: '/help/ticket/:ticketId', element: guard(<TicketScreen />) },
      { path: '/application', element: guard(<MyApplication />) },
      { path: '/profile', element: guard(<Profile />) },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

export function App() {
  return (
    <PrefsProvider storageKey="s4s.her">
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </PrefsProvider>
  )
}
