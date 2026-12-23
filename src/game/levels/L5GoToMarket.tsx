// Level 5: activate three acquisition channels; tap the customer tokens they produce.
// Win: 100 virtual customers within 20 s. All values are simulation mechanics, not research.
import { useRef, useState } from 'react'
import { Handshake, Megaphone, PenLine, UserRound } from 'lucide-react'
import { levels } from '../content'
import { Scene, SimTag, TimeBar, useKeys, useLoop, useP, useTimer, type LevelProps } from '../ui'

const GOAL = 100
const CHANNELS = [
  { icon: Megaphone, label: { ka: 'Meta Ads', en: 'Meta Ads' }, value: 5, every: 0.7 },
  { icon: PenLine, label: { ka: 'კონტენტ მარკეტინგი', en: 'Content marketing' }, value: 5, every: 0.9 },
  { icon: Handshake, label: { ka: 'პარტნიორობა სტამბებთან', en: 'Printer partnerships' }, value: 10, every: 1.2 },
]
const LIFE = 3 // seconds a token stays

interface Tok { id: number; ch: number; x: number; y: number; born: number }

export default function L5GoToMarket({ onWin, onLose }: LevelProps) {
  const p = useP()
  const lv = levels[4]
  const [, frame] = useState(0)
  const s = useRef({ t: 0, on: [false, false, false], acc: [0, 0, 0], toks: [] as Tok[], id: 0, customers: 0, over: false })
  const left = useTimer(lv.seconds, !s.current.over, () => {
    if (!s.current.over) {
      s.current.over = true
      onLose()
    }
  })

  const activate = (i: number) => (s.current.on[i] = true)
  const collect = (id: number) => {
    const g = s.current
    const tk = g.toks.find((t) => t.id === id)
    if (!tk || g.over) return
    g.toks = g.toks.filter((t) => t.id !== id)
    g.customers = Math.min(GOAL, g.customers + CHANNELS[tk.ch].value)
    if (g.customers >= GOAL) {
      g.over = true
      onWin()
    }
  }
  useKeys((k, e) => {
    if (['1', '2', '3'].includes(k)) activate(Number(k) - 1)
    if (k === ' ' || k === 'Enter') {
      e.preventDefault()
      const oldest = s.current.toks[0]
      if (oldest) collect(oldest.id)
    }
  })

  useLoop((dt) => {
    const g = s.current
    if (g.over) return
    g.t += dt
    CHANNELS.forEach((c, i) => {
      if (!g.on[i]) return
      g.acc[i] += dt
      if (g.acc[i] >= c.every) {
        g.acc[i] = 0
        g.toks.push({ id: g.id++, ch: i, x: 10 + Math.random() * 80, y: 38 + Math.random() * 44, born: g.t })
      }
    })
    g.toks = g.toks.filter((t) => g.t - t.born < LIFE)
    frame((n) => n + 1)
  })

  const g = s.current
  return (
    <Scene bg={lv.bg}>
      <div className="absolute inset-x-4 top-3 z-10 flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-sm font-semibold tabular-nums">
          <UserRound className="size-4 text-primary" aria-hidden /> {g.customers} / {GOAL}
        </span>
        <div className="flex-1"><TimeBar left={left} total={lv.seconds} label={p({ ka: 'დრო', en: 'Time' })} /></div>
        <SimTag />
      </div>
      <div className="absolute inset-x-4 top-12 z-10 grid grid-cols-3 gap-2">
        {CHANNELS.map((c, i) => (
          <button key={i} type="button" onClick={() => activate(i)} aria-pressed={g.on[i]} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-2 text-center text-[12px] font-semibold leading-tight ring-1 ring-inset transition-colors sm:flex-row sm:gap-2 sm:text-[13px] ${g.on[i] ? 'bg-primary text-white ring-primary' : 'bg-white/90 text-ink ring-line hover:ring-ink/30'}`}>
            <c.icon className="size-5 shrink-0" aria-hidden />
            <span>{p(c.label)}<span className="ml-1 hidden opacity-70 sm:inline">[{i + 1}]</span></span>
          </button>
        ))}
      </div>
      <div className="absolute inset-0">
        {g.toks.map((tk) => {
          const age = (g.t - tk.born) / LIFE
          return (
            <button key={tk.id} type="button" onPointerDown={() => collect(tk.id)} aria-label={`+${CHANNELS[tk.ch].value}`} className="pop-in absolute grid size-12 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center rounded-full bg-lime text-[13px] font-bold text-ink shadow-[0_0_0_6px_rgb(200_241_105/0.35)]" style={{ left: `${tk.x}%`, top: `${tk.y}%`, opacity: 1 - Math.max(0, age - 0.7) * 3 }}>
              +{CHANNELS[tk.ch].value}
            </button>
          )
        })}
      </div>
      <p className="pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-fit rounded-full bg-white/90 px-3 py-0.5 text-center text-[12px] font-medium text-ink-2">1 2 3 · Space · {p({ ka: 'შეეხე მომხმარებლებს', en: 'tap the customers' })}</p>
    </Scene>
  )
}
