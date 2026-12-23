// Level 6: process demo orders for a 15–18 % commission; optional AI Premium (50 ₾) subscribers.
// Win: simulated revenue exceeds simulated operating costs within 20 s.
import { useRef, useState } from 'react'
import { PackageCheck, Sparkles } from 'lucide-react'
import { levels } from '../content'
import { Pip, Scene, SimTag, TimeBar, useKeys, useLoop, useP, useTimer, type LevelProps } from '../ui'

export const COSTS = 250 // simulated operating costs, ₾
export const AI_PRICE = 50
const ORDER_VALUES = [60, 90, 45, 120, 75, 55, 100, 80] // simulated order values, ₾
const SPAWN_EVERY = 0.9
const SUB_EVERY = 2 // a new simulated subscriber every 2 s while AI Premium is on

export default function L6Business({ onWin, onLose }: LevelProps) {
  const p = useP()
  const lv = levels[5]
  const [, frame] = useState(0)
  const [rate, setRate] = useState(0.15)
  const s = useRef({ t: 0, spawn: 0, sub: 0, n: 0, queue: [] as number[], commission: 0, ai: false, subs: 0, over: false, last: '' })
  const left = useTimer(lv.seconds, !s.current.over, () => {
    if (!s.current.over) {
      s.current.over = true
      onLose()
    }
  })
  const revenue = () => s.current.commission + s.current.subs * AI_PRICE
  const check = () => {
    if (!s.current.over && revenue() > COSTS) {
      s.current.over = true
      setTimeout(onWin, 400)
    }
  }
  const process = () => {
    const g = s.current
    const v = g.queue.shift()
    if (v === undefined || g.over) return
    const c = Math.round(v * rate * 100) / 100
    g.commission += c
    g.last = `+${c.toFixed(2)} ₾`
    check()
  }
  useKeys((k, e) => {
    if (k === 'Enter' || k === ' ') (e.preventDefault(), process())
    if (k === 'a' || k === 'A') s.current.ai = true
  })

  useLoop((dt) => {
    const g = s.current
    if (g.over) return
    g.t += dt
    g.spawn += dt
    if (g.spawn >= SPAWN_EVERY && g.queue.length < 6) {
      g.spawn = 0
      g.queue.push(ORDER_VALUES[g.n++ % ORDER_VALUES.length])
    }
    if (g.ai) {
      g.sub += dt
      if (g.sub >= SUB_EVERY) {
        g.sub = 0
        g.subs++
        check()
      }
    }
    frame((n) => n + 1)
  })

  const g = s.current
  const rev = revenue()
  const max = Math.max(COSTS * 1.4, rev)
  return (
    <Scene bg={lv.bg}>
      <div className="absolute inset-x-4 top-3 z-10 flex items-center gap-3">
        <div className="flex-1"><TimeBar left={left} total={lv.seconds} label={p({ ka: 'დრო', en: 'Time' })} /></div>
        <SimTag />
      </div>
      <div className="absolute inset-0 grid grid-cols-1 gap-3 overflow-y-auto p-4 pt-10 sm:grid-cols-[1.1fr_1fr] sm:p-6 sm:pt-12">
        <div className="flex flex-col gap-3 rounded-2xl bg-white/85 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">{p({ ka: 'საკომისიო', en: 'Commission' })}</p>
            <div role="radiogroup" aria-label={p({ ka: 'საკომისიო', en: 'Commission' })} className="inline-flex rounded-full bg-sand p-0.5">
              {[0.15, 0.16, 0.17, 0.18].map((r) => (
                <button key={r} type="button" role="radio" aria-checked={rate === r} onClick={() => setRate(r)} className={`h-8 rounded-full px-2.5 text-[13px] font-semibold tabular-nums ${rate === r ? 'bg-ink text-white' : 'text-ink-2'}`}>{Math.round(r * 100)}%</button>
              ))}
            </div>
          </div>
          <ul className="flex min-h-12 flex-wrap gap-1.5" aria-label={p({ ka: 'შეკვეთები', en: 'Orders' })}>
            {g.queue.map((v, i) => (
              <li key={`${g.n}-${i}`} className="pop-in rounded-lg bg-primary-soft px-2 py-1 text-[12.5px] font-semibold tabular-nums text-primary-hover">{v} ₾</li>
            ))}
          </ul>
          <button type="button" onClick={process} disabled={!g.queue.length} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 font-semibold text-white hover:bg-primary-hover disabled:opacity-40">
            <PackageCheck className="size-5" aria-hidden /> {p({ ka: 'დამუშავება', en: 'Process order' })} <span className="text-[12px] opacity-75">Enter</span>
          </button>
          <button type="button" onClick={() => (s.current.ai = true)} aria-pressed={g.ai} className={`inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold ring-1 ring-inset ${g.ai ? 'bg-ink text-white ring-ink' : 'bg-white ring-line hover:ring-ink/30'}`}>
            <Sparkles className="size-4" aria-hidden /> AI Premium · {AI_PRICE} ₾/{p({ ka: 'თვე', en: 'mo' })} {g.ai ? `· ${g.subs}` : '[A]'}
          </button>
        </div>
        <div className="flex flex-col justify-center gap-4 rounded-2xl bg-white/85 p-4">
          {[
            { label: p({ ka: 'შემოსავალი', en: 'Revenue' }), v: rev, c: rev > COSTS ? 'bg-success' : 'bg-primary' },
            { label: p({ ka: 'საოპერაციო ხარჯი', en: 'Operating costs' }), v: COSTS, c: 'bg-ink-3' },
          ].map((b) => (
            <div key={b.label}>
              <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{b.label}</span><span className="font-semibold tabular-nums">{b.v.toFixed(2)} ₾</span></div>
              <div className="h-4 overflow-hidden rounded-full bg-sand"><div className={`h-full rounded-full transition-[width] duration-200 ${b.c}`} style={{ width: `${(b.v / max) * 100}%` }} /></div>
            </div>
          ))}
          <div className="flex items-center gap-3">
            <Pip src={lv.pip} className="w-14" />
            <p className="text-[13px] text-ink-2 tabular-nums">{g.last || '—'}</p>
          </div>
        </div>
      </div>
    </Scene>
  )
}
