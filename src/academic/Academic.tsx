// Academic-version elements. Rendered only when ACADEMIC_MODE is on; removing this folder and
// its two call sites (AppLayout, LandingPage) leaves the commercial build intact.
import { Link, useNavigate } from 'react-router-dom'
import { Gamepad2, UserRound } from 'lucide-react'
import { useStore } from '@/lib/store'
import { useT } from '@/i18n'
import { Button, ButtonLink, Container } from '@/components/ui'
import { GAME_ENABLED, GRANT_AMOUNT_TETRI } from './config'

const s = {
  bar: { ka: 'საუნივერსიტეტო ვერსია', en: 'Academic version' },
  grantShort: { ka: 'საგრანტო მოთხოვნა', en: 'Grant request' },
  guest: { ka: 'სტუმრის რეჟიმი', en: 'Guest mode' },
  start: { ka: 'თამაშის დაწყება', en: 'Start Game' },
  guestName: { ka: 'სტუმარი', en: 'Guest' },
  title: { ka: 'ვითხოვთ გრანტს Printy‑ს MVP‑ის ასაშენებლად', en: 'We are requesting a grant to build the Printy MVP' },
  lead: {
    ka: 'გრანტი დააფინანსებს პროექტის დოკუმენტაციაში აღწერილ პირველ ვერსიას, რომლითაც რეალური მომხმარებლები და სტამბები შეძლებენ მუშაობას.',
    en: 'The grant funds the first version described in the project documents, the one real customers and printers can use.',
  },
  use1: { ka: 'კატალოგი, შეკვეთა, გადახდა და სტამბის პანელი', en: 'Catalog, ordering, payments and the printer dashboard' },
  use2: { ka: 'პირველი პარტნიორი სტამბების ჩართვა საქართველოში', en: 'Onboarding the first partner printers in Georgia' },
  use3: { ka: 'უსაფრთხოების, ხელმისაწვდომობის და იურიდიული შემოწმება გაშვებამდე', en: 'Security, accessibility and legal review before launch' },
  try: {
    ka: 'საპრეზენტაციოდ: ნახე პლატფორმა სტუმრის რეჟიმში ან გაიარე Printy-ს სტარტაპის გზა შვიდდონიან თამაშში.',
    en: 'For the presentation: explore the platform in guest mode or play the seven-level Printy startup journey.',
  },
}

function useGuest() {
  const { signInDemo, backend, session } = useStore()
  const { pick } = useT()
  const navigate = useNavigate()
  return () => {
    // Guests browse without an account; with Supabase that simply means "not signed in".
    if (backend === 'demo' && !session) signInDemo({ userId: 'guest', role: 'customer', name: pick(s.guestName), email: 'guest@printy.demo', guest: true })
    navigate('/catalog')
  }
}

export function AcademicBar() {
  const { pick, money } = useT()
  const guest = useGuest()
  return (
    <div className="bg-ink text-white">
      <Container className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-1 py-1.5 text-[13px]">
        <p className="flex items-center gap-2">
          <span className="whitespace-nowrap rounded-full bg-white px-2 py-px text-[11.5px] font-semibold text-ink">{pick(s.bar)}</span>
          <span>
            {pick(s.grantShort)}: <strong className="font-semibold tabular-nums">{money(GRANT_AMOUNT_TETRI)}</strong>
          </span>
        </p>
        <div className="flex items-center gap-4">
          <button type="button" onClick={guest} className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline">
            <UserRound className="size-3.5" aria-hidden />
            {pick(s.guest)}
          </button>
          {GAME_ENABLED && (
            <Link to="/game" className="inline-flex items-center gap-1.5 font-medium text-lime underline-offset-4 hover:underline">
              <Gamepad2 className="size-3.5" aria-hidden />
              {pick(s.start)}
            </Link>
          )}
        </div>
      </Container>
    </div>
  )
}

export function GrantSection() {
  const { pick, money } = useT()
  const guest = useGuest()
  return (
    <section aria-labelledby="grant-title" className="py-20 sm:py-28">
      <Container>
        <div className="grid gap-10 rounded-[28px] bg-surface p-8 ring-1 ring-line sm:p-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div>
            <h2 id="grant-title">
              <span className="block text-2xl sm:text-3xl">{pick(s.grantShort)}</span>
              <span className="mt-2 block text-[56px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-primary sm:text-[88px]">{money(GRANT_AMOUNT_TETRI)}</span>
            </h2>
            <p className="mt-6 text-xl font-medium text-ink">{pick(s.title)}</p>
            <p className="mt-4 max-w-md text-ink-2">{pick(s.lead)}</p>
          </div>
          <div className="flex flex-col justify-between gap-10">
            <ul className="divide-y divide-line border-y border-line">
              {[s.use1, s.use2, s.use3].map((u) => (
                <li key={u.en} className="flex gap-4 py-4">
                  {/* registration mark: the print-production bullet */}
                  <svg viewBox="0 0 16 16" className="mt-1 size-4 shrink-0 text-primary" aria-hidden>
                    <circle cx="8" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M8 0v16M0 8h16" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                  <span>{pick(u)}</span>
                </li>
              ))}
            </ul>
            <div>
              <p className="max-w-md text-ink-2">{pick(s.try)}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                {GAME_ENABLED && (
                  <ButtonLink to="/game" size="lg">
                    <Gamepad2 className="size-5" aria-hidden />
                    {pick(s.start)}
                  </ButtonLink>
                )}
                <Button variant="secondary" size="lg" onClick={guest}>
                  <UserRound className="size-5" aria-hidden />
                  {pick(s.guest)}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
