import { describe, expect, it, vi } from 'vitest'
import { initialState, LEVELS, maxScore, reduce, score, type Action, type GameState } from './engine'
import { createPersistence, localProgress, LOCAL_KEY, type KeyValue, type RemoteProgress } from './progress'
import { levels, words } from './content'
import { allocate, GRANT, matchesPlan, PLAN } from './levels/L7Grant'

const run = (s: GameState, ...as: Action[]) => as.reduce(reduce, s)
const memory = (): KeyValue & { data: Record<string, string> } => {
  const data: Record<string, string> = {}
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v), removeItem: (k) => void delete data[k] }
}
const winLevel = (s: GameState) => run(s, { type: 'start' }, { type: 'win' })

describe('scoring', () => {
  it('awards 100 per completed level, max 700', () => {
    let s = initialState
    for (let i = 0; i < LEVELS; i++) s = run(winLevel(s), { type: 'next' })
    expect(score(s)).toBe(700)
    expect(maxScore).toBe(700)
    expect(s.status).toBe('finished')
  })
  it('replaying a completed level adds no points', () => {
    const s = winLevel(initialState)
    const again = run(s, { type: 'retry' }, { type: 'win' }, { type: 'prev' }, { type: 'start' }, { type: 'win' })
    expect(score(again)).toBe(100)
    expect(again.completed).toEqual([1])
  })
  it('failed levels can be retried and then score', () => {
    const lost = run(initialState, { type: 'start' }, { type: 'lose' })
    expect(lost.status).toBe('lost')
    expect(score(lost)).toBe(0)
    expect(score(run(lost, { type: 'retry' }, { type: 'win' }))).toBe(100)
  })
})

describe('level transitions', () => {
  it('ignores win/lose outside of play', () => {
    expect(run(initialState, { type: 'win' })).toEqual(initialState)
    expect(run(initialState, { type: 'lose' })).toEqual(initialState)
  })
  it('prev/next move between intros and clamp at the ends', () => {
    expect(run(initialState, { type: 'prev' }).level).toBe(1)
    const s = run(initialState, { type: 'next' }, { type: 'next' })
    expect(s).toMatchObject({ level: 3, status: 'intro' })
    expect(run(s, { type: 'prev' }).level).toBe(2)
  })
  it('level 7 finishes only when won or everything is complete', () => {
    const at7 = run(initialState, { type: 'goto', level: 7 })
    expect(run(at7, { type: 'next' }).status).toBe('intro')
    expect(run(winLevel(at7), { type: 'next' }).status).toBe('finished')
  })
  it('restart resets everything', () => {
    expect(run(winLevel(initialState), { type: 'next' }, { type: 'restart' })).toEqual(initialState)
  })
})

describe('guest persistence (localStorage)', () => {
  it('round-trips and ignores invalid data', async () => {
    const kv = memory()
    const p = createPersistence(undefined, kv)
    expect(await p.load()).toEqual([])
    await p.save([], [2, 1, 1])
    expect(JSON.parse(kv.data[LOCAL_KEY])).toEqual({ completed: [1, 2] })
    expect(p.where).toBe('local')
    kv.setItem(LOCAL_KEY, '{"completed":[9,-1,"x",3]}')
    expect(localProgress(kv).load()).toEqual([3])
  })
  it('reset clears local progress', async () => {
    const kv = memory()
    const p = createPersistence(undefined, kv)
    await p.save([], [1])
    await p.reset()
    expect(kv.data[LOCAL_KEY]).toBeUndefined()
  })
})

describe('authenticated persistence (injected remote store)', () => {
  const remote = (levels: number[] | null): RemoteProgress & { saved: number[] } => {
    const saved: number[] = []
    return { saved, load: vi.fn(async () => levels), saveLevel: vi.fn(async (l) => (saved.push(l), true)), saveTotal: vi.fn(async () => {}), reset: vi.fn(async () => {}) }
  }
  it('uses the account when signed in and writes only new levels', async () => {
    const r = remote([1, 2])
    const p = createPersistence(r, memory())
    expect(await p.load()).toEqual([1, 2])
    expect(p.where).toBe('account')
    await p.save([1, 2], [1, 2, 3])
    expect(r.saved).toEqual([3])
    expect(r.saveTotal).toHaveBeenCalledWith(300)
    await p.save([1, 2, 3], [1, 2, 3])
    expect(r.saved).toEqual([3])
  })
  it('falls back to local when nobody is signed in', async () => {
    const p = createPersistence(remote(null), memory())
    await p.load()
    expect(p.where).toBe('local')
  })
  it('keeps progress locally if the account save fails', async () => {
    const kv = memory()
    const r = remote([])
    r.saveLevel = vi.fn(async () => false)
    const p = createPersistence(r, kv)
    await p.load()
    expect(await p.save([], [1])).toBe(false)
    expect(localProgress(kv).load()).toEqual([1])
  })
  it('reset clears the account too', async () => {
    const r = remote([1])
    const p = createPersistence(r, memory())
    await p.load()
    await p.reset()
    expect(r.reset).toHaveBeenCalled()
  })
})

describe('content and level rules', () => {
  it('has exactly seven levels with ≤ 12 narrative words each, in both languages', () => {
    expect(levels).toHaveLength(7)
    for (const l of levels) for (const lang of ['ka', 'en'] as const) expect(words(l.thesis[lang]) + words(l.goal[lang]), l.thesis.en).toBeLessThanOrEqual(12)
  })
  it('grant allocation never exceeds the budget and recognises the plan', () => {
    let v = [0, 0, 0]
    for (let i = 0; i < 30; i++) v = allocate(v, 1, 1)
    expect(v.reduce((a, b) => a + b, 0)).toBe(GRANT)
    expect(matchesPlan(v)).toBe(false)
    expect(matchesPlan(PLAN)).toBe(true)
    expect(allocate([0, 0, 0], 0, -1)).toEqual([0, 0, 0])
  })
})
