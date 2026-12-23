// Level 3: product → design → printer → demo order, with a live preview. Lose: 40 s timer.
import { useId, useState } from 'react'
import { Check, Coffee, Shirt, Image as ImageIcon, ShoppingBag } from 'lucide-react'
import { levels } from '../content'
import { Pip, Scene, SimTag, TimeBar, useKeys, useP, useTimer, type LevelProps } from '../ui'

type Product = 'mug' | 'tshirt' | 'poster'
const PRODUCTS: { id: Product; icon: typeof Coffee; label: { ka: string; en: string } }[] = [
  { id: 'mug', icon: Coffee, label: { ka: 'ფინჯანი', en: 'Mug' } },
  { id: 'tshirt', icon: Shirt, label: { ka: 'მაისური', en: 'T-shirt' } },
  { id: 'poster', icon: ImageIcon, label: { ka: 'პოსტერი', en: 'Poster' } },
]
const DESIGNS = [
  { id: 0, label: { ka: 'მზე', en: 'Sun' }, colors: ['#7047EB', '#C8F169', '#1E1E23'] },
  { id: 1, label: { ka: 'წერტილები', en: 'Dots' }, colors: ['#1E1E23', '#C8F169', '#7047EB'] },
  { id: 2, label: { ka: 'ტალღა', en: 'Wave' }, colors: ['#C8F169', '#7047EB', '#FFFFFF'] },
]
// fictional demo printers, simulated prices
const PRINTERS = [
  { id: 'A', price: 24, days: 2 },
  { id: 'B', price: 21, days: 3 },
  { id: 'C', price: 19, days: 4 },
]

function Art({ d, x, y, w, h }: { d: number; x: number; y: number; w: number; h: number }) {
  const id = useId()
  const [bg, a, b] = DESIGNS[d].colors
  return (
    <g>
      <clipPath id={id}><rect x={x} y={y} width={w} height={h} rx="4" /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill={bg} />
        {d === 0 && <><circle cx={x + w * 0.6} cy={y + h * 0.4} r={Math.min(w, h) * 0.28} fill={a} /><rect x={x} y={y + h * 0.7} width={w} height={h * 0.3} fill={b} /></>}
        {d === 1 && Array.from({ length: 16 }, (_, i) => <circle key={i} cx={x + w * (0.15 + (i % 4) * 0.23)} cy={y + h * (0.15 + Math.floor(i / 4) * 0.23)} r={Math.min(w, h) * 0.07} fill={i % 3 ? a : b} />)}
        {d === 2 && <path d={`M${x} ${y + h * 0.6} q ${w * 0.25} ${-h * 0.3} ${w * 0.5} 0 t ${w * 0.5} 0 V ${y + h} H ${x} Z`} fill={a} />}
      </g>
    </g>
  )
}

function Preview({ product, design }: { product: Product | null; design: number | null }) {
  const d = design ?? -1
  return (
    <svg viewBox="0 0 200 200" className="w-full max-w-[260px]" role="img" aria-label="preview">
      <ellipse cx="100" cy="182" rx="62" ry="7" fill="#1E1E23" opacity="0.12" />
      {product === 'mug' && (
        <>
          <path d="M138 70 C 172 70, 172 130, 138 126" stroke="#E6DFD3" strokeWidth="12" fill="none" />
          <rect x="52" y="52" width="88" height="120" rx="12" fill="#FBF9F5" stroke="#E6DFD3" />
          {d >= 0 && <Art d={d} x={62} y={76} w={68} h={70} />}
        </>
      )}
      {product === 'tshirt' && (
        <>
          <path d="M70 30 C 80 42, 120 42, 130 30 L 172 48 L 186 86 L 160 96 L 152 82 L 152 178 L 48 178 L 48 82 L 40 96 L 14 86 L 28 48 Z" fill="#fff" stroke="#E6DFD3" />
          {d >= 0 && <Art d={d} x={74} y={70} w={52} h={60} />}
        </>
      )}
      {product === 'poster' && (
        <>
          <rect x="46" y="20" width="108" height="152" fill="#fff" stroke="#E6DFD3" />
          {d >= 0 && <Art d={d} x={54} y={28} w={92} h={128} />}
        </>
      )}
      {!product && <text x="100" y="105" textAnchor="middle" fontSize="12" fill="#8b8b94">?</text>}
    </svg>
  )
}

// Defined outside the level: the timer re-renders ~10×/s, and a component created inside render
// would remount on every tick, swallowing clicks. Selection fires on press for instant feedback.
function Chip({ active, onSelect, children }: { active: boolean; onSelect: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        if (e.button === 0) onSelect()
      }}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect())}
      aria-pressed={active}
      className={`flex min-h-12 items-center gap-2 rounded-xl px-3 py-2 text-left text-[14px] font-semibold ring-2 ring-inset transition-colors ${active ? 'bg-ink text-white ring-ink' : 'bg-white text-ink ring-line hover:ring-primary'}`}
    >
      {children}
    </button>
  )
}

export default function L3Product({ onWin, onLose }: LevelProps) {
  const p = useP()
  const lv = levels[2]
  const [product, setProduct] = useState<Product | null>(null)
  const [design, setDesign] = useState<number | null>(null)
  const [printer, setPrinter] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const left = useTimer(lv.seconds, !done, () => !done && onLose())
  const step = !product ? 0 : design === null ? 1 : !printer ? 2 : 3

  const order = () => {
    if (step !== 3 || done) return
    setDone(true)
    setTimeout(onWin, 700)
  }
  useKeys((k) => {
    const n = Number(k) - 1
    if (n >= 0 && n <= 2) {
      if (step === 0) setProduct(PRODUCTS[n].id)
      else if (step === 1) setDesign(n)
      else if (step === 2) setPrinter(PRINTERS[n].id)
    }
    if (k === 'Enter' && step === 3) order()
  })

  const stepLabel = [p({ ka: 'პროდუქტი', en: 'Product' }), p({ ka: 'დიზაინი', en: 'Design' }), p({ ka: 'სტამბა', en: 'Printer' })]

  return (
    <Scene bg={lv.bg}>
      <div className="absolute inset-x-4 top-3 z-10"><TimeBar left={left} total={lv.seconds} label={p({ ka: 'დრო', en: 'Time' })} /></div>
      <div className="absolute inset-0 grid grid-cols-1 gap-4 overflow-y-auto p-4 pt-10 sm:grid-cols-[1fr_1.1fr] sm:items-center sm:p-6 sm:pt-12">
        <div className="relative flex flex-col items-center justify-center rounded-2xl bg-white/70 p-4">
          <Preview product={product} design={design} />
          {done && (
            <div className="pop-in absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-white/90">
              <Pip src="/assets/game/pip-cheer.png" className="w-20" />
              <p className="flex items-center gap-1.5 font-semibold text-success"><Check className="size-5" aria-hidden /> {p({ ka: 'დემო შეკვეთა მიღებულია', en: 'Demo order placed' })}</p>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <fieldset key={i} disabled={step < i} className={`rounded-2xl bg-white/80 p-3 transition-opacity ${step < i ? 'opacity-40' : ''}`}>
              <legend className="sr-only">{stepLabel[i]}</legend>
              <p className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-ink-2">
                <span className={`grid size-5 place-items-center rounded-full text-[11px] ${step > i ? 'bg-primary text-white' : 'bg-sand'}`}>{step > i ? <Check className="size-3" aria-hidden /> : i + 1}</span>
                {stepLabel[i]}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {i === 0 && PRODUCTS.map((pr) => <Chip key={pr.id} active={product === pr.id} onSelect={() => setProduct(pr.id)}><pr.icon className="size-4 shrink-0" aria-hidden />{p(pr.label)}</Chip>)}
                {i === 1 && DESIGNS.map((d) => <Chip key={d.id} active={design === d.id} onSelect={() => setDesign(d.id)}><span className="size-4 shrink-0 rounded-full" style={{ background: `linear-gradient(135deg, ${d.colors[0]} 50%, ${d.colors[1]} 50%)` }} aria-hidden />{p(d.label)}</Chip>)}
                {i === 2 && PRINTERS.map((pr) => (
                  <Chip key={pr.id} active={printer === pr.id} onSelect={() => setPrinter(pr.id)}>
                    <span className="leading-tight">{p({ ka: 'დემო', en: 'Demo' })} {pr.id}<span className="block text-[11.5px] opacity-75">{pr.price} ₾ · {pr.days}{p({ ka: ' დღე', en: 'd' })}</span></span>
                  </Chip>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="flex items-center justify-between gap-3">
            <SimTag />
            <button type="button" disabled={step !== 3 || done} onClick={order} className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-white shadow-md transition-opacity hover:bg-primary-hover disabled:opacity-40">
              <ShoppingBag className="size-5" aria-hidden /> {p({ ka: 'შეკვეთა', en: 'Order' })}
            </button>
          </div>
        </div>
      </div>
    </Scene>
  )
}
