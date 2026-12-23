// Level 7: allocate the 25,000 GEL grant. Win: exactly the planned split, never over budget.
// Lose: submitting a different split. Then reveal six-month business targets.
import { useState } from 'react'
import { ArrowRight, Cpu, Megaphone, Minus, Plus, Server, Target } from 'lucide-react'
import { levels } from '../content'
import { Pip, Scene, useKeys, useP, type LevelProps } from '../ui'

export const GRANT = 25000
export const STEP = 1000
export const PLAN = [10000, 12000, 3000]
const ROWS = [
  { icon: Cpu, label: { ka: 'AI ხელსაწყოები და ტექნოლოგია', en: 'AI tools and technology' } },
  { icon: Megaphone, label: { ka: 'მარკეტინგი', en: 'Marketing' } },
  { icon: Server, label: { ka: 'ინფრასტრუქტურა და ოპერაციები', en: 'Infrastructure and operations' } },
]
const TARGETS = [
  { n: '20', label: { ka: 'პარტნიორი სტამბა', en: 'printing partners' } },
  { n: '1 000', label: { ka: 'რეგისტრირებული მომხმარებელი', en: 'registered users' } },
  { n: '500', label: { ka: 'დასრულებული შეკვეთა', en: 'completed orders' } },
]

export function allocate(values: number[], row: number, delta: number): number[] {
  const next = [...values]
  const total = values.reduce((a, b) => a + b, 0)
  if (delta > 0 && total + STEP > GRANT) return values // never exceed the budget
  next[row] = Math.max(0, next[row] + delta * STEP)
  return next
}
export const matchesPlan = (v: number[]) => v.every((x, i) => x === PLAN[i])

const gel = (n: number) => `${n.toLocaleString('ka-GE').replace(/ /g, ' ')} ₾`

export default function L7Grant({ onWin, onLose }: LevelProps) {
  const p = useP()
  const lv = levels[6]
  const [v, setV] = useState([0, 0, 0])
  const [row, setRow] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const total = v.reduce((a, b) => a + b, 0)
  const remaining = GRANT - total

  const submit = () => {
    if (revealed) return onWin()
    if (matchesPlan(v)) setRevealed(true)
    else onLose()
  }
  useKeys((k, e) => {
    if (revealed) {
      if (k === 'Enter') onWin()
      return
    }
    if (k === 'ArrowUp') (e.preventDefault(), setRow((r) => Math.max(0, r - 1)))
    if (k === 'ArrowDown') (e.preventDefault(), setRow((r) => Math.min(2, r + 1)))
    if (k === 'ArrowRight' || k === '+') setV((x) => allocate(x, row, 1))
    if (k === 'ArrowLeft' || k === '-') setV((x) => allocate(x, row, -1))
    if (k === 'Enter' && remaining === 0) submit()
  })

  return (
    <Scene bg={lv.bg}>
      <div className="absolute inset-0 overflow-y-auto p-4 sm:p-6">
        {!revealed ? (
          <div className="mx-auto flex max-w-xl flex-col gap-3">
            <div className="flex items-center justify-between rounded-2xl bg-white/90 px-4 py-3">
              <span className="text-sm font-medium">{p({ ka: 'დარჩენილი', en: 'Remaining' })}</span>
              <span className={`text-2xl font-semibold tabular-nums ${remaining === 0 ? 'text-success' : 'text-primary'}`} aria-live="polite">{gel(remaining)}</span>
            </div>
            {ROWS.map((r, i) => (
              <div key={i} onClick={() => setRow(i)} className={`flex items-center gap-3 rounded-2xl bg-white/90 p-3 ring-2 transition-shadow ${row === i ? 'ring-primary' : 'ring-transparent'}`}>
                <r.icon className="size-5 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold leading-tight">{p(r.label)}</p>
                  <p className="text-[12px] text-ink-2">{p({ ka: 'გეგმა', en: 'Plan' })}: {gel(PLAN[i])}</p>
                </div>
                <button type="button" aria-label={`${p(r.label)} −`} disabled={v[i] === 0} onClick={() => setV((x) => allocate(x, i, -1))} className="grid size-10 place-items-center rounded-full ring-1 ring-line hover:bg-sand disabled:opacity-30"><Minus className="size-4" aria-hidden /></button>
                <span className="w-24 text-center font-semibold tabular-nums">{gel(v[i])}</span>
                <button type="button" aria-label={`${p(r.label)} +`} disabled={remaining === 0} onClick={() => setV((x) => allocate(x, i, 1))} className="grid size-10 place-items-center rounded-full bg-ink text-white hover:bg-ink/85 disabled:opacity-30"><Plus className="size-4" aria-hidden /></button>
              </div>
            ))}
            <button type="button" disabled={remaining !== 0} onClick={submit} className="mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-hover disabled:opacity-40">
              {p({ ka: 'განაწილების დადასტურება', en: 'Confirm allocation' })} <ArrowRight className="size-4" aria-hidden />
            </button>
            <p className="text-center text-[12px] text-ink-2">↑ ↓ · ← → · Enter</p>
          </div>
        ) : (
          <div className="pop-in mx-auto flex max-w-xl flex-col items-center gap-4 rounded-3xl bg-white/95 p-6 text-center shadow-xl">
            <Pip src="/assets/game/pip-cheer.png" className="w-20" />
            <p className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-[12px] font-semibold text-white">
              <Target className="size-3.5" aria-hidden /> {p({ ka: 'ბიზნეს-მიზნები · 6 თვე', en: 'Business targets · 6 months' })}
            </p>
            <ul className="grid w-full grid-cols-3 gap-2">
              {TARGETS.map((t) => (
                <li key={t.n} className="rounded-2xl bg-primary-soft p-3">
                  <p className="text-2xl font-semibold tabular-nums text-primary-hover">{t.n}</p>
                  <p className="text-[12px] leading-tight text-ink-2">{p(t.label)}</p>
                </li>
              ))}
            </ul>
            <button type="button" onClick={onWin} className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-hover">
              {p({ ka: 'გაგრძელება', en: 'Continue' })} <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
    </Scene>
  )
}
