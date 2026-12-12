import { useState } from 'react'
import { ArrowRight, Bug, CircleCheck, Trash2 } from 'lucide-react'
import { BrandIcon, CropChips, ListenButton, bi, dayNum, kg, monthShort, usePrefs } from '@s4s/ui'
import type { CropKey, DryBags } from '@/api'
import { CROPS, cropVars } from '@/lib/crops'
import { CardHead } from './CardHead'

/** H-2: raw in → processed → dry bags for one crop, month to date, with waste and clean trips. */
export function DryBagsCard({ data }: { data: DryBags }) {
  const { t, lang } = usePrefs()
  const [crop, setCrop] = useState<CropKey>(data.crops[0]?.crop ?? 'onion')
  const f = data.crops.find((c) => c.crop === crop)
  if (!f) return null
  const c = CROPS[crop]
  const kgU = t(bi('किलो', 'kg'))
  const clean = f.insectRejections === 0
  const say = bi(
    `${c.name.mr}: ${f.rawInKg} किलो आला, ${f.processedKg} किलो प्रक्रिया, ${f.bags} बॅग तयार. ${f.wasteKg} किलो वाया.`,
    `${c.name.en}: ${f.rawInKg} kilos in, ${f.processedKg} processed, ${f.bags} bags made. ${f.wasteKg} kilos wasted.`,
  )
  return (
    <section className="home-card drybags" style={cropVars(crop)} aria-label={t(bi('सुक्या बॅगा', 'Dry bags'))}>
      <CardHead icon={<BrandIcon name={c.icon} size={22} />} title={t(bi(`${c.name.mr} ते सुक्या बॅगा`, `${c.name.en} to dry bags`))} right={<ListenButton compact text={say} />} />
      <div className="row between" style={{ marginTop: 6 }}>
        <CropChips label={t(bi('पीक निवडा', 'Pick a crop'))} value={crop} onChange={setCrop}
          items={data.crops.map((x) => ({ key: x.crop, label: t(CROPS[x.crop].name), icon: CROPS[x.crop].icon, color: CROPS[x.crop].color }))} />
        <span className="mut s12">{dayNum(data.from)}–{dayNum(data.to)} {monthShort(data.to, lang)}</span>
      </div>
      <div className="flow">
        <div className="flow-box raw"><BrandIcon name={c.icon} size={30} /><b className="num">{Math.round(f.rawInKg).toLocaleString('en-IN')}</b><small>{kgU}</small><span className="tag">{t(bi('कच्चा आवक', 'Raw in'))}</span></div>
        <ArrowRight size={18} className="flow-arrow" />
        <div className="flow-box proc"><BrandIcon name="r2c9" size={30} /><b className="num">{Math.round(f.processedKg).toLocaleString('en-IN')}</b><small>{kgU}</small><span className="tag">{t(bi('प्रक्रिया', 'Processed'))}</span></div>
        <ArrowRight size={18} className="flow-arrow" />
        <div className="flow-box bags"><BrandIcon name="r2c6" size={30} /><b className="num">{kg(f.sfgKg)}</b><small>{kgU}</small><span className="tag">{t(bi(`${f.bags} बॅग`, `${f.bags} bags`))}</span></div>
      </div>
      <div className="center" style={{ marginTop: 10 }}><span className="waste-pill"><Trash2 size={14} />{t(bi(`${kg(f.wasteKg)} किलो वाया (${f.wastePct}%)`, `${kg(f.wasteKg)} kg waste (${f.wastePct}%)`))}</span></div>
      <div className={`trips ${clean ? 'ok' : 'warn'}`}>
        {clean ? <CircleCheck size={18} /> : <Bug size={18} />}
        <span>{t(bi(`${f.trips} पैकी ${f.cleanTrips} खेपा स्वच्छ · ${f.insectRejections} कीटकांमुळे नाकारल्या`, `${f.cleanTrips} of ${f.trips} clean trips · ${f.insectRejections} insect rejection${f.insectRejections === 1 ? '' : 's'}`))}</span>
      </div>
    </section>
  )
}
