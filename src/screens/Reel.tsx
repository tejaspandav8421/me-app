import { Navigate, useParams } from 'react-router'
import { Splash, useData } from '@s4s/ui'
import { api } from '@/api'

/** V4: reels now play inside their module (Shorts-style). Old /reel/:id links open that module at that video. */
export function ReelScreen() {
  const { reelId = '' } = useParams()
  const { data } = useData(() => api.learn.state(), [])
  if (!data) return <Splash />
  const m = data.modules.find((x) => x.videos.some((v) => v.id === reelId))
  return <Navigate to={m ? `/learn/module/${m.id}?v=${reelId}` : '/learn'} replace />
}
