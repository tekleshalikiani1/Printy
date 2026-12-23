// Level 1: three-lane runner through a fragmented printing market. Win: reach the mug. Lose: 3 hits.
import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, CircleHelp, Clock, Coffee, Heart, ListX } from 'lucide-react'
import { levels } from '../content'
import { Pip, Scene, useKeys, useLoop, useP, useSwipe, type LevelProps } from '../ui'

const DURATION = 16 // seconds of track
const SPEED = 62 // % of field height per second
const PIP_Y = 80
const KINDS = [
  { icon: CircleHelp, label: { ka: 'ფასი?', en: 'Price?' } },
  { icon: Clock, label: { ka: 'პასუხი 3 დღეში', en: 'Reply in 3 days' } },
  { icon: ListX, label: { ka: '1 არჩევანი', en: 'One option' } },
]
// [spawn time, lanes]: never all three lanes, so every wave is passable.
const WAVES: [number, number[]][] = [
  [0.8, [1]], [2.2, [0]], [3.4, [2, 1]], [4.9, [0]], [6.1, [1, 2]], [7.5, [0, 1]], [8.9, [2]], [10.1, [1]], [11.3, [0, 2]], [12.7, [1, 0]], [13.9, [2]],
]

interface Ob { id: number; lane: number; y: number; kind: number; hit: boolean }

export default function L1Problem({ onWin, onLose }: LevelProps) {
  const p = useP()
  const lv = levels[0]
  const [, frame] = useState(0)
  const s = useRef({ t: 0, lane: 1, obs: [] as Ob[], next: 0, hits: 0, hurtAt: -9, over: false })
  const move = (d: -1 | 1) => (s.current.lane = Math.max(0, Math.min(2, s.current.lane + d)))

  useKeys((k) => {
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') move(-1)
    if (k === 'ArrowRight' || k === 'd' || k === 'D') move(1)
  })
  const swipe = useSwipe((dir, axis) => axis === 'x' && move(dir))

  useLoop((dt) => {
    const g = s.current
    if (g.over) return
    g.t += dt
    while (g.next < WAVES.length && WAVES[g.next][0] <= g.t) {
      WAVES[g.next][1].forEach((lane, i) => g.obs.push({ id: g.next * 10 + i, lane, y: -12, kind: (g.next + i) % 3, hit: false }))
      g.next++
    }
    for (const o of g.obs) {
      o.y += SPEED * dt
      if (!o.hit && o.lane === g.lane && o.y > PIP_Y - 10 && o.y < PIP_Y + 6) {
        o.hit = true
        g.hits++
        g.hurtAt = g.t
      }
    }
    g.obs = g.obs.filter((o) => o.y < 115)
    if (g.hits >= 3) {
      g.over = true
      onLose()
    } else if (g.t >= DURATION) {
      g.over = true
      onWin()
    }
    frame((n) => n + 1)
  })

  const g = s.current
  const laneX = (l: number) => `${(l * 2 + 1) * (100 / 6)}%`
  const mugY = Math.min(PIP_Y - 14, -15 + Math.max(0, g.t - (DURATION - 1.6)) * 60)

  return (
    <Scene bg={lv.bg}>
      <div className="absolute inset-x-4 top-3 z-10 flex items-center gap-3">
        <span className="flex gap-1" aria-label={`${3 - g.hits}/3`}>
          {[0, 1, 2].map((i) => (
            <Heart key={i} className={`size-5 ${i < 3 - g.hits ? 'fill-[#e9604a] text-[#e9604a]' : 'text-ink/25'}`} aria-hidden />
          ))}
        </span>
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/70" role="progressbar" aria-valuenow={Math.round((g.t / DURATION) * 100)} aria-valuemin={0} aria-valuemax={100}>
          <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (g.t / DURATION) * 100)}%` }} />
        </span>
        <Coffee className="size-5 text-primary" aria-hidden />
      </div>

      <div className="absolute inset-0 touch-none" {...swipe}>
        {[1, 2].map((i) => (
          <span key={i} className="absolute inset-y-0 w-px border-l-2 border-dashed border-ink/15" style={{ left: `${(i * 100) / 3}%` }} aria-hidden />
        ))}
        {g.obs.map((o) => {
          const K = KINDS[o.kind]
          return (
            <div key={o.id} data-obstacle className={`absolute flex -translate-x-1/2 items-center gap-2 rounded-2xl px-4 py-3 text-[15px] font-bold text-white shadow-[0_10px_24px_rgb(30_30_35/0.35)] ring-4 ring-white transition-opacity sm:text-base ${o.hit ? 'opacity-30' : ''} ${o.kind === 0 ? 'bg-[#e9604a]' : o.kind === 1 ? 'bg-ink' : 'bg-primary'}`} style={{ left: laneX(o.lane), top: `${o.y}%` }}>
              <K.icon className="size-5 shrink-0" aria-hidden />
              <span className="whitespace-nowrap">{p(K.label)}</span>
            </div>
          )
        })}
        {g.t > DURATION - 1.6 && (
          <div className="absolute -translate-x-1/2 rounded-2xl bg-lime p-2 shadow-lg" style={{ left: laneX(1), top: `${mugY}%` }}>
            <Coffee className="size-7 text-ink" aria-hidden />
          </div>
        )}
        <div className="absolute w-20 -translate-x-1/2 transition-[left] duration-150 ease-out sm:w-24" style={{ left: laneX(g.lane), top: `${PIP_Y - 8}%` }}>
          <Pip src={lv.pip} hurt={g.t - g.hurtAt < 0.4} className="w-full" />
        </div>
      </div>

      <p className="pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-fit rounded-full bg-white/90 px-3 py-0.5 flex items-center justify-center gap-2 text-[12px] font-medium text-ink-2">
        <ChevronLeft className="size-4" aria-hidden /> ← → · A D · {p({ ka: 'შეხება / გასმა', en: 'tap / swipe' })} <ChevronRight className="size-4" aria-hidden />
      </p>
    </Scene>
  )
}
