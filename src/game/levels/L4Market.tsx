// Level 4: race a generic "traditional ordering" pacer. Each advantage token boosts Pip.
// Win: finish first. Lose: the pacer finishes first. Simulation mechanics, not a market claim.
import { useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Flag, Palette, ReceiptText, Store } from 'lucide-react'
import { levels } from '../content'
import { Pip, Scene, SimTag, useKeys, useLoop, useP, useSwipe, type LevelProps } from '../ui'

const TOKENS = [
  { at: 25, lane: 1, icon: ReceiptText, label: { ka: 'გამჭვირვალე ფასი', en: 'Price transparency' } },
  { at: 50, lane: 0, icon: Palette, label: { ka: 'პერსონალიზაცია', en: 'Customisation' } },
  { at: 75, lane: 1, icon: Store, label: { ka: 'ბევრი პარტნიორი', en: 'Many partners' } },
]
const BASE = 6.25 // track % per second
const BOOST = 2.2
const PACER = 100 / 11.5 // pacer finishes in 11.5 s; all three boosts finish in ≈ 11.3 s

export default function L4Market({ onWin, onLose }: LevelProps) {
  const p = useP()
  const lv = levels[3]
  const [, frame] = useState(0)
  const s = useRef({ x: 0, pacer: 0, lane: 0, got: [] as number[], over: false })
  const setLane = (l: number) => (s.current.lane = Math.max(0, Math.min(1, l)))

  useKeys((k, e) => {
    if (['ArrowUp', 'w', 'W'].includes(k)) (e.preventDefault(), setLane(0))
    if (['ArrowDown', 's', 'S'].includes(k)) (e.preventDefault(), setLane(1))
  })
  const touch = useSwipe(
    (dir, axis) => axis === 'y' && setLane(dir > 0 ? 1 : 0),
    (_fx, fy) => setLane(fy < 0.5 ? 0 : 1),
  )

  useLoop((dt) => {
    const g = s.current
    if (g.over) return
    g.pacer = Math.min(100, g.pacer + PACER * dt)
    const prev = g.x
    g.x = Math.min(100, g.x + (BASE + BOOST * g.got.length) * dt)
    TOKENS.forEach((tk, i) => {
      if (!g.got.includes(i) && prev <= tk.at && g.x >= tk.at && tk.lane === g.lane) g.got.push(i)
    })
    if (g.x >= 100) {
      g.over = true
      onWin()
    } else if (g.pacer >= 100) {
      g.over = true
      onLose()
    }
    frame((n) => n + 1)
  })

  const g = s.current
  const pos = (v: number) => `calc(${v} * (100% - 5rem) / 100 + 0.5rem)`

  return (
    <Scene bg={lv.bg}>
      <div className="absolute inset-x-4 top-3 z-10 flex flex-wrap items-center gap-2">
        {TOKENS.map((tk, i) => (
          <span key={i} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${g.got.includes(i) ? 'bg-primary text-white' : 'bg-white/80 text-ink-2'}`}>
            <tk.icon className="size-3.5" aria-hidden /> {p(tk.label)}
          </span>
        ))}
        <span className="ml-auto"><SimTag /></span>
      </div>

      <div className="absolute inset-x-3 bottom-10 top-14 flex flex-col gap-2">
        {/* pacer lane */}
        <div className="relative h-[24%] rounded-2xl bg-ink/10">
          <span className="absolute left-3 top-1 text-[11px] font-semibold text-ink-2">{p({ ka: 'ტრადიციული შეკვეთა', en: 'Traditional ordering' })}</span>
          <div className="absolute top-1/2 grid h-9 w-12 -translate-y-1/2 place-items-center rounded-xl bg-ink-3 text-white" style={{ left: pos(g.pacer) }}>
            <ReceiptText className="size-5 opacity-70" aria-hidden />
          </div>
          <Flag className="absolute right-2 top-1/2 size-5 -translate-y-1/2 text-ink-2" aria-hidden />
        </div>
        {/* player lanes */}
        <div className="relative flex-1 touch-none rounded-2xl bg-white/50" {...touch}>
          <span className="absolute inset-x-3 top-1/2 border-t-2 border-dashed border-ink/15" aria-hidden />
          {TOKENS.map((tk, i) =>
            g.got.includes(i) ? null : (
              <div key={i} className="float-y absolute grid size-11 -translate-y-1/2 place-items-center rounded-full bg-lime shadow-[0_0_0_6px_rgb(200_241_105/0.35)]" style={{ left: pos(tk.at), top: tk.lane ? '75%' : '25%' }}>
                <tk.icon className="size-5 text-ink" aria-hidden />
              </div>
            ),
          )}
          <div className="absolute w-14 -translate-y-1/2 transition-[top] duration-150 ease-out sm:w-16" style={{ left: pos(g.x), top: g.lane ? '75%' : '25%' }}>
            <Pip src={lv.pip} className="w-full" />
          </div>
          <Flag className="absolute right-2 top-1/2 size-6 -translate-y-1/2 text-primary" aria-hidden />
        </div>
      </div>
      <p className="pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-fit rounded-full bg-white/90 px-3 py-0.5 flex items-center justify-center gap-1 text-[12px] font-medium text-ink-2">
        <ChevronUp className="size-4" aria-hidden /><ChevronDown className="size-4" aria-hidden /> W S · {p({ ka: 'შეეხე ზოლს', en: 'tap a lane' })}
      </p>
    </Scene>
  )
}
