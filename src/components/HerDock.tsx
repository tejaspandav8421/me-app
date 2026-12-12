import { GraduationCap, Landmark, Layers, Wrench } from 'lucide-react'
import { Dock, bi } from '@s4s/ui'

/** काम · कर्ज · (होम) · शिका · मदत. The centre tab is Home: it opens on the Recent card. */
export function HerDock() {
  return (
    <Dock todayTo="/me/home" todayLabel={bi('होम', 'Home')} items={[
      { to: '/me/work', label: bi('काम', 'Work'), Icon: Layers },
      { to: '/me/loan', label: bi('कर्ज', 'Loan'), Icon: Landmark },
      { to: '/me/learn', label: bi('शिका', 'Learn'), Icon: GraduationCap },
      { to: '/me/help', label: bi('मदत', 'Help'), Icon: Wrench },
    ]} />
  )
}
