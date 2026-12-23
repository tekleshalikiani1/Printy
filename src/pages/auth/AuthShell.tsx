import type { ReactNode } from 'react'
import { useT } from '@/i18n'
import { ProductArt } from '@/components/ProductArt'
import { Container } from '@/components/ui'

export function AuthShell({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  const { t } = useT()
  return (
    <Container className="grid gap-12 py-10 sm:py-16 lg:grid-cols-[1fr_1fr] lg:gap-20">
      <div className="mx-auto w-full max-w-md lg:mx-0 lg:py-6">
        <h1 className="text-3xl sm:text-[40px]">{title}</h1>
        <p className="mt-3 text-ink-2">{lead}</p>
        <div className="mt-9">{children}</div>
      </div>
      <div className="relative hidden overflow-hidden rounded-[28px] bg-primary p-12 text-white lg:flex lg:flex-col lg:justify-between" aria-hidden>
        <p className="max-w-xs text-[34px] font-semibold leading-[1.15] tracking-[-0.02em]">{t('brand.slogan')}</p>
        <div className="relative mt-10 h-[340px]">
          <div className="absolute left-0 top-6 w-[52%] rotate-[-6deg] rounded-2xl bg-bg p-4 shadow-pop">
            <ProductArt kind="poster" className="w-full" />
          </div>
          <div className="absolute right-4 top-0 w-[40%] rotate-[5deg] rounded-2xl bg-bg p-3 shadow-pop">
            <ProductArt kind="mug" variant={2} className="w-full" />
          </div>
          <div className="absolute bottom-0 right-[18%] w-[38%] rotate-[-3deg] rounded-2xl bg-lime p-3 shadow-pop">
            <ProductArt kind="stickers" variant={1} className="w-full" />
          </div>
        </div>
      </div>
    </Container>
  )
}
