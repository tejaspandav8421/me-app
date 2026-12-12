import { Navigate, useParams } from 'react-router'

/** V3 (HP-3): complaints open in place on Track a complaint, so old ticket links land there with it open. */
export function TicketScreen() {
  const { ticketId = '' } = useParams()
  return <Navigate to={`/help/complaints?open=${encodeURIComponent(ticketId)}`} replace />
}
