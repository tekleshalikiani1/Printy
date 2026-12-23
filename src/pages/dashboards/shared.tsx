import type { ReactNode } from 'react'
import { productBySlug } from '@/data/catalog'
import type { Order } from '@/lib/store'
import { useT } from '@/i18n'
import { ProductArt } from '@/components/ProductArt'
import { Container, StatusBadge, cx } from '@/components/ui'
import { optionSummary } from '../CartPage'

export function DashboardShell({ title, subtitle, aside, children }: { title: string; subtitle?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <Container>
      <div className="flex flex-col gap-3 border-b border-line pb-6 pt-10 sm:flex-row sm:items-end sm:justify-between sm:pt-12">
        <div>
          <h1 className="text-3xl sm:text-[36px]">{title}</h1>
          {subtitle && <div className="mt-2 text-ink-2">{subtitle}</div>}
        </div>
        {aside}
      </div>
      <div className="pt-8">{children}</div>
    </Container>
  )
}

export function OrderItems({ order }: { order: Order }) {
  const { t, pick, money } = useT()
  return (
    <ul className="divide-y divide-line">
      {order.items.map((it, i) => {
        const p = productBySlug(it.productSlug)!
        return (
          <li key={i} className="flex items-center gap-4 py-3">
            <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-sand">
              <ProductArt kind={p.art} className="size-12" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {pick(p.name)} × {it.qty}
              </p>
              <p className="truncate text-[13px] text-ink-2">{optionSummary(p.slug, it.options, pick)}</p>
              <p className="truncate text-[13px] text-ink-2">{it.design ? t('cart.design', { name: it.design.fileName }) : t('cart.noDesign')}</p>
            </div>
            <p className="tabular-nums">{money(it.total)}</p>
          </li>
        )
      })}
    </ul>
  )
}

export function Timeline({ order }: { order: Order }) {
  const { t, date } = useT()
  return (
    <ol className="relative ml-1.5 border-l border-line">
      {order.history.map((h, i) => {
        const last = i === order.history.length - 1
        return (
          <li key={i} className="relative pb-4 pl-5 last:pb-0">
            <span className={cx('absolute -left-[5px] top-1.5 size-2.5 rounded-full ring-4 ring-surface', last ? 'bg-primary' : 'bg-ink-3')} aria-hidden />
            <p className={cx('text-sm', last ? 'font-semibold' : 'text-ink-2')}>{t(`status.${h.status}`)}</p>
            <p className="text-[12.5px] text-ink-2">
              <time dateTime={h.at}>{date(h.at)}</time> · {t(`roles.${h.actor === 'system' ? 'admin' : h.actor}`)}
            </p>
          </li>
        )
      })}
    </ol>
  )
}

export function OrderRowButton({ order, selected, onSelect, meta }: { order: Order; selected: boolean; onSelect: () => void; meta: string }) {
  const { money, date } = useT()
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected || undefined}
      className={cx('flex w-full items-center justify-between gap-4 rounded-xl px-4 py-3.5 text-left transition-colors', selected ? 'bg-surface ring-2 ring-primary' : 'bg-surface ring-1 ring-line hover:ring-ink/25')}
    >
      <span className="min-w-0">
        <span className="block font-semibold tabular-nums">{order.number}</span>
        <span className="block truncate text-[13px] text-ink-2">
          {meta} · {date(order.createdAt)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <StatusBadge status={order.status} />
        <span className="text-sm tabular-nums">{money(order.total)}</span>
      </span>
    </button>
  )
}
