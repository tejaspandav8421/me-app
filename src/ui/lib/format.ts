/** Number and contact formatting shared by both apps. Indian grouping everywhere (1,20,000). */
export const rupees = (n: number) => `₹${Math.round(Number(n || 0)).toLocaleString('en-IN')}`
export const lakh = (n: number) => `₹${(Number(n || 0) / 100000).toFixed(1)} L`
export const kg = (n: number, digits = 1) => { const v = Number(n || 0); return v.toLocaleString('en-IN', { minimumFractionDigits: v % 1 ? digits : 0, maximumFractionDigits: digits }) }
export const int = (n: number) => Math.round(Number(n || 0)).toLocaleString('en-IN')
export const pct = (n: number, digits = 1) => `${Number(n || 0).toFixed(digits)}%`

/** Phone links. Numbers are stored as 10 digits; we add +91. */
export const tel = (phone: string) => { const d = phone.replace(/\D/g, ''); return d.startsWith('1800') ? `tel:${d}` : `tel:+91${d.slice(-10)}` }
export const whatsapp = (phone: string, text = '') => `https://wa.me/91${phone.replace(/\D/g, '').slice(-10)}${text ? `?text=${encodeURIComponent(text)}` : ''}`

/** Masking for IDs shown on screen. The frontend never needs the full number. */
export const maskPhone = (phone: string) => { const d = phone.replace(/\D/g, '').slice(-10); return d.length < 10 ? d : `${d.slice(0, 2)}••• ••${d.slice(7)}` }
export const maskAadhaar = (last4: string) => `XXXX XXXX ${last4}`
export const maskAccount = (first4: string, last4: string) => `${first4} •••• ${last4}`

/** Validation helpers used by the field forms. */
export const isMobile = (v: string) => /^[6-9]\d{9}$/.test(v.replace(/\D/g, ''))
export const isPan = (v: string) => /^[A-Z]{5}\d{4}[A-Z]$/.test(v.toUpperCase())
