// Shared game building blocks. Game-only: imports nothing from the marketplace.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { L } from './content'

export const LangCtx = createContext<'ka' | 'en'>('ka')
export const useP = () => {
  const lang = useContext(LangCtx)
  return (v: L) => v[lang]
}

export interface LevelProps {
  onWin: () => void
  onLose: () => void
}

/** requestAnimationFrame loop; dt in seconds, capped so a background tab doesn't teleport things. */
export function useLoop(cb: (dt: number, t: number) => void, running = true) {
  const ref = useRef(cb)
  ref.current = cb
  useEffect(() => {
    if (!running) return
    let raf = 0
    let last = performance.now()
    let t = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      t += dt
      ref.current(dt, t)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running])
}

/** keydown/keyup handler; ignores typing in inputs. */
export function useKeys(onDown: (key: string, e: KeyboardEvent) => void, onUp?: (key: string) => void) {
  const d = useRef(onDown)
  const u = useRef(onUp)
  d.current = onDown
  u.current = onUp
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      d.current(e.key, e)
    }
    const up = (e: KeyboardEvent) => u.current?.(e.key)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])
}

/** Swipe on an element → direction; a short tap reports which half (or onTap with field coords). */
export function useSwipe(onSwipe: (dir: -1 | 1, axis: 'x' | 'y') => void, onTap?: (fx: number, fy: number) => void) {
  const start = useRef<{ x: number; y: number } | null>(null)
  return {
    onPointerDown: (e: React.PointerEvent) => (start.current = { x: e.clientX, y: e.clientY }),
    onPointerUp: (e: React.PointerEvent) => {
      if (!start.current) return
      const dx = e.clientX - start.current.x
      const dy = e.clientY - start.current.y
      start.current = null
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
        const fx = (e.clientX - r.left) / r.width
        const fy = (e.clientY - r.top) / r.height
        if (onTap) onTap(fx, fy)
        else onSwipe(fx < 0.5 ? -1 : 1, 'x')
        return
      }
      if (Math.abs(dx) > Math.abs(dy)) onSwipe(dx > 0 ? 1 : -1, 'x')
      else onSwipe(dy > 0 ? 1 : -1, 'y')
    },
  }
}

export function Pip({ src, className = '', flip = false, hurt = false }: { src: string; className?: string; flip?: boolean; hurt?: boolean }) {
  return (
    <img
      src={`${src}?v=3`} // bump when sprites change (browsers cache them)
      alt="Pip"
      draggable={false}
      className={`pointer-events-none select-none drop-shadow-[0_8px_10px_rgb(30_30_35/0.25)] ${hurt ? 'animate-[pip-hurt_400ms_ease-out]' : ''} ${className}`}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    />
  )
}

/** Countdown in seconds (re-renders ~10×/s); calls onTimeout once. seconds = 0 disables it. */
export function useTimer(seconds: number, running: boolean, onTimeout: () => void) {
  const [left, setLeft] = useState(seconds)
  const acc = useRef(seconds)
  const done = useRef(false)
  useLoop((dt) => {
    if (done.current) return
    acc.current = Math.max(0, acc.current - dt)
    if (Math.abs(acc.current - left) >= 0.1 || acc.current === 0) setLeft(acc.current)
    if (acc.current === 0) {
      done.current = true
      onTimeout()
    }
  }, running && seconds > 0)
  return left
}

export function TimeBar({ left, total, label }: { left: number; total: number; label: string }) {
  const pct = total ? (left / total) * 100 : 0
  return (
    <div className="flex items-center gap-2 text-[12px] font-semibold text-ink" role="timer" aria-label={`${label}: ${Math.ceil(left)}`}>
      <span className="tabular-nums">{Math.ceil(left)}s</span>
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/70">
        <span className={`block h-full rounded-full transition-[width] duration-100 ${pct < 25 ? 'bg-[#e9604a]' : 'bg-primary'}`} style={{ width: `${pct}%` }} />
      </span>
    </div>
  )
}

export function Pad({ children, label, onPress, className = '' }: { children: ReactNode; label: string; onPress: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault()
        onPress()
      }}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPress())}
      className={`grid size-14 touch-none place-items-center rounded-2xl bg-white/90 text-ink shadow-[0_4px_14px_rgb(30_30_35/0.15)] ring-1 ring-line active:scale-95 ${className}`}
    >
      {children}
    </button>
  )
}

export function SimTag() {
  const p = useP()
  return <span className="rounded-full bg-ink/85 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">{p({ ka: 'სიმულაცია', en: 'Simulation' })}</span>
}

/** Scene frame: background art behind a light wash so game elements stay legible. */
export function Scene({ bg, children, className = '' }: { bg: string; children: ReactNode; className?: string }) {
  return (
    <div className={`relative isolate h-full w-full overflow-hidden rounded-[24px] ${className}`}>
      <img src={bg} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-[#faf8f5]/60" />
      {children}
    </div>
  )
}
