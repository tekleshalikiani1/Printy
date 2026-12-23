// Printy — Build Your Printing Empire. Isolated game (GAME_PLAN.md): imports nothing from the
// marketplace; Supabase progress arrives only as the injected `remote` store.
import { lazy, Suspense, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, Check, Cloud, HardDrive, Play, RotateCcw, Trophy } from 'lucide-react'
import { initialState, LEVELS, maxScore, reduce, score } from './engine'
import { levels, ui } from './content'
import { createPersistence, type RemoteProgress } from './progress'
import { LangCtx, Pip } from './ui'

const LEVEL_VIEWS = [
  lazy(() => import('./levels/L1Problem')),
  lazy(() => import('./levels/L2Idea')),
  lazy(() => import('./levels/L3Product')),
  lazy(() => import('./levels/L4Market')),
  lazy(() => import('./levels/L5GoToMarket')),
  lazy(() => import('./levels/L6Business')),
  lazy(() => import('./levels/L7Grant')),
]

export default function GameRoot({ remote }: { remote?: RemoteProgress }) {
  const { i18n } = useTranslation()
  const lang = i18n.language === 'en' ? 'en' : 'ka'
  const p = (v: { ka: string; en: string }) => v[lang]
  const [state, dispatch] = useReducer(reduce, initialState)
  const [attempt, setAttempt] = useState(0)
  const [where, setWhere] = useState<'local' | 'account'>('local')
  const [saveFailed, setSaveFailed] = useState(false)
  const [justScored, setJustScored] = useState(false)
  const persistence = useMemo(() => createPersistence(remote), [remote])
  const saved = useRef<number[] | null>(null)
  // The key press that ends a level must not also press the overlay's freshly focused button.
  const shownAt = useRef(0)
  useEffect(() => {
    shownAt.current = performance.now()
  }, [state.status, state.level])
  const settled = () => performance.now() - shownAt.current > 350
  const guard = (fn: () => void) => () => settled() && fn()

  // load once, then write every change of the completed set
  useEffect(() => {
    persistence.load().then((completed) => {
      saved.current = completed
      setWhere(persistence.where)
      dispatch({ type: 'load', completed })
    })
  }, [persistence])
  useEffect(() => {
    if (saved.current === null || state.completed.join() === saved.current.join()) return
    const prev = saved.current
    saved.current = state.completed
    persistence.save(prev, state.completed).then((ok) => setSaveFailed(!ok))
  }, [state.completed, persistence])

  const lv = levels[state.level - 1]
  const View = LEVEL_VIEWS[state.level - 1]
  const playing = state.status === 'playing'

  const start = () => {
    setAttempt((a) => a + 1)
    dispatch(state.status === 'intro' ? { type: 'start' } : { type: 'retry' })
  }
  const win = () => {
    setJustScored(!state.completed.includes(state.level))
    dispatch({ type: 'win' })
  }
  const restart = async () => {
    if (!window.confirm(p(ui.restartConfirm))) return
    await persistence.reset()
    saved.current = []
    dispatch({ type: 'restart' })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (playing || e.target instanceof HTMLInputElement || !settled()) return
      if (e.key === 'Enter') {
        e.preventDefault()
        if (state.status === 'won') dispatch({ type: 'next' })
        else if (state.status === 'intro' || state.status === 'lost') start()
      }
      if (e.key === 'n' || e.key === 'N') dispatch({ type: 'next' })
      if (e.key === 'p' || e.key === 'P') dispatch({ type: 'prev' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const total = score(state)
  const canNext = state.level < LEVELS || state.completed.length === LEVELS

  return (
    <LangCtx.Provider value={lang}>
      <div className="flex min-h-dvh flex-col bg-bg text-ink">
        <header className="mx-auto flex w-full max-w-[1100px] flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-4 sm:px-6">
          <a href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden /> {p(ui.back)}
          </a>
          <h1 className="order-last w-full text-lg font-semibold tracking-tight sm:order-none sm:w-auto sm:flex-1 sm:text-center">{p(ui.game)}</h1>
          <div className="ml-auto inline-flex rounded-full bg-white p-0.5 text-[12.5px] font-semibold ring-1 ring-line">
            {(['ka', 'en'] as const).map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => i18n.changeLanguage(l)} className={`h-7 rounded-full px-2.5 ${lang === l ? 'bg-ink text-white' : 'text-ink-2'}`}>
                {l === 'ka' ? 'ქარ' : 'EN'}
              </button>
            ))}
          </div>
        </header>

        {/* HUD: progress + score */}
        <div className="mx-auto mt-3 flex w-full max-w-[1100px] flex-wrap items-center gap-3 px-4 sm:px-6">
          <ol className="flex gap-1.5" aria-label={p(ui.level)}>
            {levels.map((l, i) => {
              const n = i + 1
              const done = state.completed.includes(n)
              const current = n === state.level && state.status !== 'finished'
              return (
                <li key={n}>
                  <button
                    type="button"
                    onClick={() => !playing && dispatch({ type: 'goto', level: n })}
                    disabled={playing}
                    aria-current={current ? 'step' : undefined}
                    aria-label={`${p(ui.level)} ${n}: ${p(l.title)}${done ? ' ✓' : ''}`}
                    className={`grid size-8 place-items-center rounded-full text-[13px] font-semibold tabular-nums transition-all disabled:cursor-default ${current ? 'bg-primary text-white ring-4 ring-primary/20' : done ? 'bg-lime text-ink' : 'bg-white text-ink-2 ring-1 ring-line'}`}
                  >
                    {done && !current ? <Check className="size-4" aria-hidden /> : n}
                  </button>
                </li>
              )
            })}
          </ol>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-sm font-semibold ring-1 ring-line" aria-live="polite">
            <Trophy className="size-4 text-primary" aria-hidden /> {p(ui.score)}: <span className="tabular-nums">{total} / {maxScore}</span>
          </p>
          <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-2">
            {where === 'account' ? <Cloud className="size-4" aria-hidden /> : <HardDrive className="size-4" aria-hidden />}
            {saveFailed ? p(ui.saveFailed) : where === 'account' ? p(ui.savedAccount) : p(ui.savedLocal)}
          </span>
          <button type="button" onClick={restart} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm ring-1 ring-line hover:bg-white">
            <RotateCcw className="size-4" aria-hidden /> {p(ui.restart)}
          </button>
        </div>

        <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-4 sm:px-6">
          {state.status === 'finished' ? (
            <section className="pop-in flex flex-col items-center gap-5 rounded-[28px] bg-white p-6 text-center ring-1 ring-line sm:p-10" aria-labelledby="fin">
              <Pip src="/assets/game/pip-cheer.png" className="w-28" />
              <h2 id="fin" className="text-3xl font-semibold tracking-tight">{p(ui.finishTitle)}</h2>
              <p className="text-4xl font-semibold tabular-nums text-primary">{total} / {maxScore}</p>
              <ol className="grid w-full max-w-3xl gap-2 text-left sm:grid-cols-2">
                {levels.map((l, i) => (
                  <li key={i} className="flex gap-3 rounded-2xl bg-bg p-3 text-[14px]">
                    <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-semibold ${state.completed.includes(i + 1) ? 'bg-lime' : 'bg-sand'}`}>{i + 1}</span>
                    <span>{p(l.thesis)}</span>
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap justify-center gap-3">
                <button type="button" onClick={restart} className="inline-flex h-12 items-center gap-2 rounded-full px-6 font-semibold ring-1 ring-line hover:bg-bg"><RotateCcw className="size-4" aria-hidden /> {p(ui.playAgain)}</button>
                <a href="/" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-hover">{p(ui.toMarket)} <ArrowRight className="size-4" aria-hidden /></a>
              </div>
            </section>
          ) : (
            <div key={state.level} className="pop-in relative h-[min(68dvh,560px)] min-h-[420px]">
              {playing ? (
                <Suspense fallback={null}>
                  <View key={attempt} onWin={win} onLose={() => dispatch({ type: 'lose' })} />
                </Suspense>
              ) : (
                <div className="relative isolate flex h-full items-center justify-center overflow-hidden rounded-[24px] p-4">
                  <img src={lv.bg} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
                  <div className="absolute inset-0 -z-10 bg-ink/35" />
                  <div className="pop-in flex w-full max-w-md flex-col items-center gap-3 rounded-[24px] bg-white p-6 text-center shadow-2xl" role="dialog" aria-labelledby="ov-title">
                    <Pip src={state.status === 'lost' ? '/assets/game/pip-think.png' : state.status === 'won' ? '/assets/game/pip-cheer.png' : lv.pip} className="w-24" />
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-2">{p(ui.level)} {state.level} / {LEVELS}</p>
                    <h2 id="ov-title" className="text-2xl font-semibold tracking-tight">
                      {state.status === 'won' ? p(ui.won) : state.status === 'lost' ? p(ui.lost) : p(lv.title)}
                    </h2>
                    {state.status === 'won' ? (
                      <>
                        <p className="text-[17px] font-medium">{p(lv.thesis)}</p>
                        <p className="rounded-full bg-lime px-3 py-1 text-sm font-semibold">{justScored ? '+100' : p(ui.alreadyDone)}</p>
                      </>
                    ) : (
                      <p className="text-ink-2">{p(lv.goal)}</p>
                    )}
                    <div className="mt-2 flex flex-wrap justify-center gap-2">
                      {state.status === 'won' && (
                        <button type="button" onClick={guard(start)} className="inline-flex h-12 items-center gap-2 rounded-full px-5 font-semibold ring-1 ring-line hover:bg-bg"><RotateCcw className="size-4" aria-hidden /> {p(ui.retry)}</button>
                      )}
                      {state.status === 'won' ? (
                        <button type="button" autoFocus onClick={guard(() => dispatch({ type: 'next' }))} className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-hover">{p(ui.next)} <ArrowRight className="size-4" aria-hidden /></button>
                      ) : (
                        <button type="button" autoFocus onClick={guard(start)} className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-hover">
                          {state.status === 'lost' ? <RotateCcw className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
                          {state.status === 'lost' ? p(ui.retry) : p(ui.start)}
                        </button>
                      )}
                    </div>
                    <p className="text-[12px] text-ink-2">Enter</p>
                  </div>
                </div>
              )}
            </div>
          )}

          <nav className="mt-4 flex items-center justify-between gap-3" aria-label={p(ui.level)}>
            <button type="button" onClick={() => dispatch({ type: 'prev' })} disabled={playing || (state.level === 1 && state.status !== 'finished')} className="inline-flex h-11 items-center gap-2 rounded-full px-5 ring-1 ring-line hover:bg-white disabled:opacity-35">
              <ArrowLeft className="size-4" aria-hidden /> {p(ui.prev)}
            </button>
            <span className="text-[12px] text-ink-2">P · N</span>
            <button type="button" onClick={() => dispatch({ type: 'next' })} disabled={playing || state.status === 'finished' || !canNext} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-white hover:bg-ink/85 disabled:opacity-35">
              {p(ui.next)} <ArrowRight className="size-4" aria-hidden />
            </button>
          </nav>
        </main>
      </div>
    </LangCtx.Provider>
  )
}
