import type { Lang } from './i18n'

/**
 * "ऐका" (Listen) reads text aloud with the phone's own voice (Web Speech API).
 * Marathi voice first, Hindi as a fallback, then any voice. For production you can
 * replace this with recorded Marathi audio per card (pass an audio URL instead).
 */
export function speak(text: string, lang: Lang, onEnd?: () => void): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) { onEnd?.(); return () => {} }
  const synth = window.speechSynthesis
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const voices = synth.getVoices()
  const want = lang === 'mr' ? ['mr-IN', 'mr', 'hi-IN', 'hi'] : ['en-IN', 'en-GB', 'en-US', 'en']
  const voice = want.map((w) => voices.find((v) => v.lang.toLowerCase().startsWith(w.toLowerCase()))).find(Boolean)
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? (lang === 'mr' ? 'mr-IN' : 'en-IN')
  u.rate = 0.92
  u.onend = () => onEnd?.()
  u.onerror = () => onEnd?.()
  synth.speak(u)
  return () => synth.cancel()
}

export const stopSpeaking = () => { if (typeof window !== 'undefined') window.speechSynthesis?.cancel() }
