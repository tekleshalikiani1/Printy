// Drawn product imagery (PRODUCT.md: no photography yet). Replace per product by swapping
// this component's output for an <img> once real photos exist.
import { createContext, useContext, useId } from 'react'
import type { ArtKind } from '@/data/catalog'

const palettes = [
  { bg: '#7047EB', a: '#C8F169', b: '#1E1E23', c: '#F4EFE6' },
  { bg: '#F4EFE6', a: '#7047EB', b: '#1E1E23', c: '#C8F169' },
  { bg: '#1E1E23', a: '#C8F169', b: '#7047EB', c: '#F4EFE6' },
  { bg: '#C8F169', a: '#1E1E23', b: '#7047EB', c: '#FFFFFF' },
]

/** When set, every printable area shows the customer's uploaded image instead of the sample art. */
const DesignCtx = createContext<string | undefined>(undefined)

/** The printed design: the customer's file if given, else an abstract sample composition. */
function Artwork({ x, y, w, h, v = 0 }: { x: number; y: number; w: number; h: number; v?: number }) {
  const id = useId()
  const design = useContext(DesignCtx)
  if (design)
    return (
      <g>
        <clipPath id={id}>
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
        <rect x={x} y={y} width={w} height={h} fill="#fff" />
        <image href={design} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`} />
      </g>
    )
  const p = palettes[v % palettes.length]
  const r = Math.min(w, h)
  return (
    <g>
      <clipPath id={id}>
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill={p.bg} />
        <circle cx={x + w * 0.62} cy={y + h * 0.36} r={r * 0.3} fill={p.a} />
        <path
          d={`M${x - 4} ${y + h * 0.78} C ${x + w * 0.3} ${y + h * 0.55}, ${x + w * 0.55} ${y + h * 0.98}, ${x + w + 4} ${y + h * 0.7} L ${x + w + 4} ${y + h + 4} L ${x - 4} ${y + h + 4} Z`}
          fill={p.b}
        />
        <circle cx={x + w * 0.24} cy={y + h * 0.28} r={r * 0.07} fill={p.c} />
        <path
          d={`M${x + w * 0.12} ${y + h * 0.56} q ${w * 0.1} ${-h * 0.08} ${w * 0.2} 0 t ${w * 0.2} 0 t ${w * 0.2} 0`}
          stroke={p.c}
          strokeWidth={Math.max(2, r * 0.025)}
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </g>
  )
}

function Shadow({ cx, cy, rx, ry = 10 }: { cx: number; cy: number; rx: number; ry?: number }) {
  const id = useId()
  return (
    <>
      <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="7" />
      </filter>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#1E1E23" opacity="0.14" filter={`url(#${id})`} />
    </>
  )
}

function Poster({ v }: { v: number }) {
  return (
    <>
      <rect x="112" y="62" width="186" height="268" fill="#1E1E23" opacity="0.08" transform="translate(6 8)" rx="2" />
      <rect x="112" y="62" width="186" height="268" fill="#fff" rx="2" />
      <Artwork x={124} y={74} w={162} h={226} v={v} />
      <rect x="124" y="308" width="70" height="5" rx="2.5" fill="#1E1E23" opacity="0.7" />
      <rect x="124" y="318" width="44" height="4" rx="2" fill="#1E1E23" opacity="0.25" />
      <rect x="190" y="52" width="30" height="16" rx="3" fill="#1E1E23" />
    </>
  )
}

function Canvas({ v }: { v: number }) {
  return (
    <>
      <Shadow cx={205} cy={330} rx={120} />
      <path d="M296 84 L314 96 L314 330 L296 318 Z" fill="#1E1E23" opacity="0.85" />
      <path d="M100 318 L296 318 L314 330 L118 330 Z" fill="#1E1E23" opacity="0.6" />
      <Artwork x={100} y={84} w={196} h={234} v={v} />
    </>
  )
}

function Mug({ v }: { v: number }) {
  return (
    <>
      <Shadow cx={200} cy={312} rx={98} />
      <path d="M258 168 C 318 168, 318 270, 258 262" stroke="#ECE6DB" strokeWidth="20" fill="none" strokeLinecap="round" />
      <path d="M258 168 C 318 168, 318 270, 258 262" stroke="#1E1E23" strokeOpacity="0.08" strokeWidth="20" fill="none" strokeLinecap="round" />
      <path d="M118 120 L262 120 L262 288 Q262 308 242 308 L138 308 Q118 308 118 288 Z" fill="#FBF9F5" />
      <Artwork x={132} y={150} w={116} h={120} v={v} />
      <path d="M118 120 L262 120 L262 288 Q262 308 242 308 L226 308 Q246 308 246 288 L246 120 Z" fill="#1E1E23" opacity="0.06" />
      <ellipse cx="190" cy="120" rx="72" ry="13" fill="#E6DFD3" />
      <ellipse cx="190" cy="121" rx="62" ry="9" fill={v % 2 ? '#7047EB' : '#2A2A31'} />
    </>
  )
}

function Stickers({ v }: { v: number }) {
  const st1 = useId()
  const st2 = useId()
  return (
    <>
      <Shadow cx={205} cy={320} rx={130} />
      <g transform="rotate(-8 150 170)">
        <circle cx="150" cy="170" r="70" fill="#fff" />
        <clipPath id={st1}>
          <circle cx="150" cy="170" r="60" />
        </clipPath>
        <g clipPath={`url(#${st1})`}>
          <Artwork x={90} y={110} w={120} h={120} v={v} />
        </g>
      </g>
      <g transform="rotate(10 268 196)">
        <rect x="208" y="140" width="122" height="112" rx="34" fill="#fff" />
        <clipPath id={st2}>
          <rect x="218" y="150" width="102" height="92" rx="26" />
        </clipPath>
        <g clipPath={`url(#${st2})`}>
          <Artwork x={218} y={150} w={102} h={92} v={v + 1} />
        </g>
      </g>
      <g transform="rotate(-4 196 280)">
        <path d="M150 250 h92 a26 26 0 0 1 0 52 h-92 a26 26 0 0 1 0 -52z" fill="#fff" />
        <path d="M152 258 h88 a18 18 0 0 1 0 36 h-88 a18 18 0 0 1 0 -36z" fill="#7047EB" />
        <rect x="160" y="272" width="64" height="8" rx="4" fill="#C8F169" />
      </g>
    </>
  )
}

function Notebook({ v }: { v: number }) {
  const nb = useId()
  return (
    <>
      <Shadow cx={205} cy={330} rx={110} />
      <rect x="128" y="70" width="168" height="250" rx="10" fill="#E9E3D9" transform="translate(6 6)" />
      <rect x="122" y="66" width="168" height="250" rx="10" fill="#fff" />
      <clipPath id={nb}>
        <rect x="122" y="66" width="168" height="250" rx="10" />
      </clipPath>
      <g clipPath={`url(#${nb})`}>
        <Artwork x={122} y={66} w={168} h={250} v={v + 2} />
        <rect x="122" y="66" width="12" height="250" fill="#1E1E23" opacity="0.18" />
      </g>
      <rect x="262" y="66" width="9" height="250" fill="#1E1E23" opacity="0.85" />
    </>
  )
}

function Cards({ v }: { v: number }) {
  const cd = useId()
  return (
    <>
      <Shadow cx={205} cy={300} rx={130} />
      <g transform="rotate(-10 200 210)">
        <rect x="90" y="150" width="220" height="122" rx="6" fill="#7047EB" />
        <circle cx="270" cy="190" r="16" fill="#C8F169" />
      </g>
      <g transform="rotate(4 210 220)">
        <rect x="100" y="170" width="220" height="122" rx="6" fill="#fff" />
        <clipPath id={cd}>
          <rect x="100" y="170" width="70" height="122" rx="6" />
        </clipPath>
        <g clipPath={`url(#${cd})`}>
          <Artwork x={100} y={170} w={70} h={122} v={v} />
        </g>
        <rect x="186" y="196" width="96" height="10" rx="5" fill="#1E1E23" />
        <rect x="186" y="214" width="64" height="7" rx="3.5" fill="#1E1E23" opacity="0.35" />
        <rect x="186" y="250" width="110" height="6" rx="3" fill="#1E1E23" opacity="0.25" />
        <rect x="186" y="262" width="80" height="6" rx="3" fill="#1E1E23" opacity="0.25" />
      </g>
    </>
  )
}

function Tote({ v }: { v: number }) {
  return (
    <>
      <Shadow cx={200} cy={338} rx={110} />
      <path d="M160 150 C 160 70, 240 70, 240 150" stroke="#DCCFB8" strokeWidth="12" fill="none" />
      <path d="M118 140 L282 140 L292 330 L108 330 Z" fill={v % 2 ? '#2A2A31' : '#EFE5D2'} />
      <path d="M118 140 L282 140 L283 156 L117 156 Z" fill="#1E1E23" opacity="0.08" />
      <Artwork x={150} y={180} w={100} h={110} v={v} />
    </>
  )
}

function Tshirt({ v }: { v: number }) {
  const fill = v % 2 ? '#2A2A31' : '#FFFFFF'
  return (
    <>
      <Shadow cx={200} cy={340} rx={110} />
      <path
        d="M152 70 C 170 92, 230 92, 248 70 L 318 100 L 346 168 L 300 186 L 288 160 L 288 330 L 112 330 L 112 160 L 100 186 L 54 168 L 82 100 Z"
        fill={fill}
        stroke="#1E1E23"
        strokeOpacity="0.08"
        strokeWidth="2"
      />
      <path d="M152 70 C 170 92, 230 92, 248 70 C 236 104, 164 104, 152 70 Z" fill="#1E1E23" opacity="0.1" />
      <Artwork x={160} y={130} w={80} h={96} v={v + 1} />
    </>
  )
}

const drawings: Record<ArtKind, (p: { v: number }) => React.JSX.Element> = {
  poster: Poster,
  canvas: Canvas,
  mug: Mug,
  stickers: Stickers,
  notebook: Notebook,
  cards: Cards,
  tote: Tote,
  tshirt: Tshirt,
}

export function ProductArt({ kind, variant = 0, className = '', label, designUrl }: { kind: ArtKind; variant?: number; className?: string; label?: string; designUrl?: string }) {
  const Drawing = drawings[kind]
  return (
    <svg viewBox="0 0 400 400" className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <DesignCtx.Provider value={designUrl}>
        <Drawing v={variant} />
      </DesignCtx.Provider>
    </svg>
  )
}
