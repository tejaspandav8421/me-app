import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Tiny loader for API calls. Screens call `useData(() => api.work.month(key), [key])`.
 * Swap for TanStack Query or SWR later without touching the API layer.
 */
export function useData<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | undefined>(undefined)
  const [error, setError] = useState<unknown>(null)
  const [loading, setLoading] = useState(true)
  const fnRef = useRef(fn)
  fnRef.current = fn
  const seq = useRef(0)

  const reload = useCallback(async () => {
    const n = ++seq.current
    setLoading(true)
    try {
      const v = await fnRef.current()
      if (n === seq.current) { setData(v); setError(null) }
    } catch (e) {
      if (n === seq.current) setError(e)
    } finally {
      if (n === seq.current) setLoading(false)
    }
  }, [])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void reload() }, deps)
  return { data, error, loading, reload, setData }
}
