import { useEffect, useRef, useState } from 'react'

/** Hold-to-speak voice note: works without microphone permission too (the timer still runs, so the flow continues). */
export function useVoiceNote() {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [voice, setVoice] = useState<Blob | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const started = useRef(0)
  const tick = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => () => { if (tick.current) clearInterval(tick.current) }, [])

  const start = async () => {
    if (recording) return
    setRecording(true); started.current = Date.now(); setSeconds(0)
    tick.current = setInterval(() => setSeconds(Math.round((Date.now() - started.current) / 1000)), 250)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      chunks.current = []
      mr.ondataavailable = (e) => chunks.current.push(e.data)
      mr.onstop = () => { setVoice(new Blob(chunks.current, { type: mr.mimeType })); stream.getTracks().forEach((x) => x.stop()) }
      mr.start(); recorder.current = mr
    } catch { recorder.current = null }
  }
  const stop = () => {
    if (!recording) return
    setRecording(false)
    if (tick.current) clearInterval(tick.current)
    setSeconds(Math.max(1, Math.round((Date.now() - started.current) / 1000)))
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }
  const clear = () => { setSeconds(0); setVoice(null) }
  return { recording, seconds, voice, start, stop, clear, mmss: `0:${String(seconds).padStart(2, '0')}` }
}
