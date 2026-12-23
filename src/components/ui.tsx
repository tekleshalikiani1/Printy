import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Loader2, Lock, Minus, Plus } from 'lucide-react'
import type { OrderStatus } from '@shared/orderStatus'
import { useT } from '@/i18n'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type Variant = 'primary' | 'secondary' | 'ghost' | 'dark'
type Size = 'sm' | 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap rounded-full transition-[background-color,color,box-shadow,transform] duration-200 ease-out active:translate-y-px disabled:opacity-45 disabled:pointer-events-none'
const variants: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-hover shadow-[0_1px_2px_rgb(112_71_235/0.3)]',
  secondary: 'bg-surface text-ink ring-1 ring-inset ring-line hover:ring-ink/30',
  ghost: 'text-ink hover:bg-sand',
  dark: 'bg-ink text-white hover:bg-ink/85',
}
const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-13 px-7 text-base',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra = '') {
  return cx(base, variants[variant], sizes[size], extra)
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

export function Button({ variant = 'primary', size = 'md', className = '', ...rest }: ButtonProps) {
  return <button {...rest} className={buttonClass(variant, size, className)} />
}

export function ButtonLink({ to, variant = 'primary', size = 'md', className = '', children }: { to: string; variant?: Variant; size?: Size; className?: string; children: ReactNode }) {
  return (
    <Link to={to} className={buttonClass(variant, size, className)}>
      {children}
    </Link>
  )
}

/** A control whose feature is not live yet: visibly locked, with its reason always on screen. */
export function Unavailable({ label, reason, size = 'md', block = false }: { label: string; reason: string; size?: Size; block?: boolean }) {
  const id = useId()
  return (
    <div className={cx('flex flex-col gap-1.5', block && 'w-full')}>
      <button
        type="button"
        aria-disabled="true"
        aria-describedby={id}
        onClick={(e) => e.preventDefault()}
        className={cx(base, sizes[size], 'cursor-not-allowed border border-dashed border-ink-3/60 text-ink-2 bg-transparent', block && 'w-full')}
      >
        <Lock className="size-4" aria-hidden />
        {label}
      </button>
      <p id={id} className="text-[13px] leading-snug text-ink-2">
        {reason}
      </p>
    </div>
  )
}

export function Container({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={cx('mx-auto w-full max-w-[1240px] px-5 sm:px-8', className)}>{children}</div>
}

type Tone = 'neutral' | 'primary' | 'lime' | 'success' | 'warning' | 'danger'
const tones: Record<Tone, string> = {
  neutral: 'bg-sand text-ink-2',
  primary: 'bg-primary-soft text-primary-hover',
  lime: 'bg-lime text-ink',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
}

export function Badge({ tone = 'neutral', children, className = '' }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12.5px] font-medium', tones[tone], className)}>{children}</span>
}

const statusTone: Record<OrderStatus, Tone> = {
  pending_payment: 'warning',
  paid: 'primary',
  in_production: 'primary',
  ready: 'primary',
  shipped: 'primary',
  delivered: 'success',
  completed: 'success',
  disputed: 'danger',
  cancelled: 'neutral',
  refunded: 'neutral',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useT()
  return (
    <Badge tone={statusTone[status]}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {t(`status.${status}`)}
    </Badge>
  )
}

export function DemoTag() {
  const { t } = useT()
  return <Badge tone="neutral" className="!text-[11.5px] uppercase tracking-wide">{t('common.demo')}</Badge>
}

const inputBase =
  'w-full rounded-xl bg-surface px-3.5 h-11 text-[15px] text-ink ring-1 ring-inset ring-line placeholder:text-ink-3 transition-shadow focus:outline-none focus:ring-2 focus:ring-primary aria-[invalid=true]:ring-danger'

export function Field({ label, hint, error, children, id }: { label: string; hint?: string; error?: string; children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode; id?: string }) {
  const auto = useId()
  const fid = id ?? auto
  const desc = error ? `${fid}-err` : hint ? `${fid}-hint` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fid} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children({ id: fid, 'aria-describedby': desc, 'aria-invalid': error ? true : undefined })}
      {error ? (
        <p id={`${fid}-err`} className="text-[13px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${fid}-hint`} className="text-[13px] text-ink-2">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputBase, props.className)} />
}

export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(inputBase, 'appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 fill=%27none%27 stroke=%27%2353535c%27 stroke-width=%272%27%3E%3Cpath d=%27m4 6 4 4 4-4%27/%3E%3C/svg%3E")] bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-10', className)} />
}

/** Radio group rendered as pills; native inputs keep keyboard behaviour. */
export function Choice<T extends string>({ legend, name, value, options, onChange }: { legend: string; name: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="cursor-pointer">
            <input type="radio" className="peer sr-only" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span className="inline-flex h-10 items-center rounded-full px-4 text-sm ring-1 ring-inset ring-line bg-surface text-ink transition-colors hover:ring-ink/30 peer-checked:bg-ink peer-checked:text-white peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function QtyStepper({ value, min = 1, onChange, label }: { value: number; min?: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex h-11 items-center rounded-full bg-surface ring-1 ring-inset ring-line">
      <button type="button" className="grid size-11 place-items-center rounded-full text-ink hover:bg-sand disabled:opacity-35" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`${label} −`}>
        <Minus className="size-4" aria-hidden />
      </button>
      <input
        type="number"
        inputMode="numeric"
        aria-label={label}
        min={min}
        value={value}
        onChange={(e) => onChange(Math.max(min, Number(e.target.value) || min))}
        className="w-14 bg-transparent text-center tabular-nums font-medium focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" className="grid size-11 place-items-center rounded-full text-ink hover:bg-sand" onClick={() => onChange(value + 1)} aria-label={`${label} +`}>
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  )
}

/** Image tile with printer's crop marks at the corners. */
export function CropTile({ children, className = '', tone = 'sand' }: { children: ReactNode; className?: string; tone?: 'sand' | 'white' | 'primary' }) {
  const bg = tone === 'white' ? 'bg-surface' : tone === 'primary' ? 'bg-primary-soft' : 'bg-sand'
  return (
    <div className={cx('relative isolate overflow-hidden rounded-2xl', bg, className)}>
      {(['top-3 left-3', 'top-3 right-3 rotate-90', 'bottom-3 right-3 rotate-180', 'bottom-3 left-3 -rotate-90'] as const).map((pos) => (
        <svg key={pos} viewBox="0 0 12 12" className={cx('pointer-events-none absolute size-3 text-ink/30', pos)} aria-hidden>
          <path d="M0 4.5H4.5V0" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
      ))}
      {children}
    </div>
  )
}

export function PageHeader({ title, lead, children }: { title: string; lead?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 pb-8 pt-10 sm:flex-row sm:items-end sm:justify-between sm:pt-14">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-[40px] sm:leading-[1.1]">{title}</h1>
        {lead && <p className="mt-3 text-ink-2">{lead}</p>}
      </div>
      {children}
    </div>
  )
}

export function EmptyState({ title, lead, action, art }: { title: string; lead?: string; action?: ReactNode; art?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-14 text-center">
      {art && <div className="mb-5 w-28">{art}</div>}
      <h2 className="text-lg">{title}</h2>
      {lead && <p className="mt-2 max-w-sm text-ink-2">{lead}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function Notice({ tone = 'neutral', children, icon }: { tone?: 'neutral' | 'warning' | 'success' | 'primary'; children: ReactNode; icon?: ReactNode }) {
  const t = { neutral: 'bg-sand text-ink-2', warning: 'bg-warning-soft text-warning', success: 'bg-success-soft text-success', primary: 'bg-primary-soft text-primary-hover' }[tone]
  return (
    <div className={cx('flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm', t)}>
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div>{children}</div>
    </div>
  )
}

export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { value: T; label: string; count?: number }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-line">
      {items.map((it) => (
        <button
          key={it.value}
          role="tab"
          type="button"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
          className={cx(
            '-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors',
            value === it.value ? 'border-ink text-ink' : 'border-transparent text-ink-2 hover:text-ink',
          )}
        >
          {it.label}
          {it.count !== undefined && <span className="rounded-full bg-sand px-1.5 text-xs tabular-nums text-ink-2">{it.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2 font-semibold tracking-tight text-ink', className)}>
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#7047EB" />
        <path d="M11 23V9h6a4.5 4.5 0 0 1 0 9h-6" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="23" cy="23" r="2.5" fill="#C8F169" />
      </svg>
      <span className="text-[20px]">printy</span>
    </span>
  )
}

/** Shows an action error; messages starting with "errors." are translation keys. */
export function ErrorNotice({ error }: { error: string | null }) {
  const { t } = useT()
  if (!error) return null
  const text = error.startsWith('errors.') ? t(error) : t('errors.generic', { msg: error })
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>{text}</p>
    </div>
  )
}

export function Spinner({ className = 'size-4' }: { className?: string }) {
  return <Loader2 className={cx('animate-spin', className)} aria-hidden />
}

export function PageLoading() {
  const { t } = useT()
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-2 text-ink-2" role="status">
      <Spinner /> {t('flow.loading')}
    </div>
  )
}

export { cx }
