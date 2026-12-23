// Level 2: move Pip, collect Speed / Simplicity / Choice. All three unlock the marketplace.
import { useRef, useState } from 'react'
import { LayoutGrid, MousePointerClick, Store, Zap } from 'lucide-react'
import { levels } from '../content'
import { Pip, Scene, TimeBar, useKeys, useLoop, useP, useSwipe, useTimer, type LevelProps } from '../ui'

const TOKENS = [
  { icon: Zap, label: { ka: 'სისწრაფე', en: 'Speed' }, x: 18, y: 28 },
  { icon: MousePointerClick, label: { ka: 'სიმარტივე', en: 'Simplicity' }, x: 82, y: 30 },
  { icon: LayoutGrid, label: { ka: 'არჩევანი', en: 'Choice' }, x: 52, y: 80 },
]
const SPEED = 46 // % per second
/** Ideas drift on slow orbits around their home point. */
export const tokenPos = (i: number, t: number): [number, number] => {
  const tk = TOKENS[i]
  return [Math.max(10, Math.min(90, tk.x + 11 * Math.sin(t * 1.1 + i * 2.1))), Math.max(18, Math.min(86, tk.y + 9 * Math.cos(t * 0.9 + i * 1.7)))]
}
const DIRS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
}

export default function L2Idea({ onWin, onLose }: LevelProps) {
  const p = useP()
  const lv = levels[1]
  const field = useRef<HTMLDivElement>(null)
  const [, frame] = useState(0)
  const s = useRef({ x: 50, y: 50, follow: -1, target: null as null | [number, number], held: new Set<string>(), got: [] as number[], wonAt: 0, over: false, t: 0 })
  const left = useTimer(lv.seconds, !s.current.over && s.current.got.length < 3, () => {
    if (!s.current.over) {
      s.current.over = true
      onLose()
    }
  })

  useKeys(
    (k, e) => {
      if (DIRS[k]) {
        e.preventDefault()
        s.current.held.add(k)
        s.current.target = null
        s.current.follow = -1
      }
    },
    (k) => s.current.held.delete(k),
  )
  // tap: on/near an idea → chase it as it moves; elsewhere → walk to that point
  const touch = useSwipe(
    () => undefined,
    (fx, fy) => {
      const g = s.current
      const near = TOKENS.map((_, i) => i).filter((i) => !g.got.includes(i)).map((i) => ({ i, d: Math.hypot(tokenPos(i, g.t)[0] - fx * 100, tokenPos(i, g.t)[1] - fy * 100) })).sort((a, b) => a.d - b.d)[0]
      g.follow = near && near.d < 16 ? near.i : -1
      g.target = [fx * 100, fy * 100]
    },
  )

  useLoop((dt) => {
    const g = s.current
    g.t += dt
    if (g.got.length === 3) {
      if (!g.over && g.t - g.wonAt > 0.9) {
        g.over = true
        onWin()
      }
      frame((n) => n + 1)
      return
    }
    let vx = 0
    let vy = 0
    for (const k of g.held) {
      vx += DIRS[k][0]
      vy += DIRS[k][1]
    }
    if (g.follow >= 0 && !g.got.includes(g.follow)) g.target = tokenPos(g.follow, g.t)
    if (g.target) {
      const dx = g.target[0] - g.x
      const dy = g.target[1] - g.y
      const d = Math.hypot(dx, dy)
      if (d < 1.5) g.target = null
      else [vx, vy] = [dx / d, dy / d]
    }
    const n = Math.hypot(vx, vy) || 1
    g.x = Math.max(6, Math.min(94, g.x + (vx / n) * SPEED * dt))
    g.y = Math.max(10, Math.min(90, g.y + (vy / n) * SPEED * dt))
    const r = field.current?.getBoundingClientRect()
    const aspect = r ? r.width / r.height : 1.6
    TOKENS.forEach((_, i) => {
      const [tx, ty] = tokenPos(i, g.t)
      if (!g.got.includes(i) && Math.hypot((tx - g.x) * aspect, ty - g.y) < 12) {
        g.got.push(i)
        if (g.got.length === 3) g.wonAt = g.t
      }
    })
    frame((n) => n + 1)
  })

  const g = s.current
  const unlocked = g.got.length === 3

  return (
    <Scene bg={lv.bg}>
      <div className="absolute inset-x-4 top-3 z-10 flex flex-wrap items-center gap-3">
        <div className="flex gap-1.5">
          {TOKENS.map((tk, i) => (
            <span key={i} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold transition-colors ${g.got.includes(i) ? 'bg-primary text-white' : 'bg-white/80 text-ink-2'}`}>
              <tk.icon className="size-3.5" aria-hidden /> {p(tk.label)}
            </span>
          ))}
        </div>
        <div className="min-w-32 flex-1">
          <TimeBar left={left} total={lv.seconds} label={p({ ka: 'დრო', en: 'Time' })} />
        </div>
      </div>

      <div ref={field} className="absolute inset-0 touch-none" {...touch}>
        {TOKENS.map((tk, i) =>
          g.got.includes(i) ? null : (
            <div key={i} data-idea={i} className="absolute grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-lime ring-4 ring-ink shadow-[0_0_0_10px_rgb(200_241_105/0.45),0_10px_24px_rgb(30_30_35/0.3)]" style={{ left: `${tokenPos(i, g.t)[0]}%`, top: `${tokenPos(i, g.t)[1]}%` }}>
              <tk.icon className="size-7 text-ink" aria-hidden />
              <span className="absolute top-full mt-2 whitespace-nowrap rounded-full bg-ink px-3 py-1 text-[13px] font-bold text-white">{p(tk.label)}</span>
            </div>
          ),
        )}
        <div className="absolute w-16 -translate-x-1/2 -translate-y-1/2 sm:w-20" style={{ left: `${g.x}%`, top: `${g.y}%` }}>
          <Pip src={lv.pip} className="w-full" />
        </div>
        {unlocked && (
          <div className="pop-in absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 rounded-3xl bg-white px-8 py-6 text-center shadow-2xl">
            <div className="flex gap-2">
              {[0, 1, 2].map((i) => (
                <span key={i} className="grid size-10 place-items-center rounded-xl bg-primary-soft">
                  <Store className="size-5 text-primary" aria-hidden />
                </span>
              ))}
            </div>
            <p className="text-xl font-semibold">Printy</p>
          </div>
        )}
      </div>
      <p className="pointer-events-none absolute inset-x-0 bottom-2 mx-auto w-fit rounded-full bg-white/90 px-3 py-0.5 text-center text-[12px] font-medium text-ink-2">↑ ↓ ← → · WASD · {p({ ka: 'შეეხე გზის მისაცემად', en: 'tap to steer' })}</p>
    </Scene>
  )
}
