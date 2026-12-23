// Game progress persistence. Guests: localStorage. Signed-in players: a RemoteProgress store
// injected by src/app/routes/gameRoute.tsx (the only bridge to the marketplace / Supabase).
import { normalize } from './engine'

/** Injected remote store. load() returns null when nobody is signed in (use local). */
export interface RemoteProgress {
  load(): Promise<number[] | null>
  saveLevel(level: number): Promise<boolean>
  saveTotal(totalScore: number): Promise<void>
  reset(): Promise<void>
}

export interface KeyValue {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
  removeItem(k: string): void
}

export const LOCAL_KEY = 'printy-game:v2'

export function localProgress(store: KeyValue = localStorage) {
  return {
    load(): number[] {
      try {
        const v = JSON.parse(store.getItem(LOCAL_KEY) ?? '{}') as { completed?: unknown }
        return Array.isArray(v.completed) ? normalize(v.completed as number[]) : []
      } catch {
        return []
      }
    },
    save(completed: number[]) {
      store.setItem(LOCAL_KEY, JSON.stringify({ completed: normalize(completed) }))
    },
    clear() {
      store.removeItem(LOCAL_KEY)
    },
  }
}

/**
 * Decides where progress lives and keeps it in sync: remote when signed in, else local.
 * Only newly completed levels are written, so replays never duplicate rows or points.
 */
export function createPersistence(remote: RemoteProgress | undefined, store: KeyValue = localStorage) {
  const local = localProgress(store)
  let where: 'local' | 'account' = 'local'
  return {
    get where() {
      return where
    },
    async load(): Promise<number[]> {
      const r = remote ? await remote.load().catch(() => null) : null
      if (r) {
        where = 'account'
        return normalize(r)
      }
      where = 'local'
      return local.load()
    },
    /** returns false if the account save failed (progress then kept locally) */
    async save(prev: number[], next: number[]): Promise<boolean> {
      const added = normalize(next).filter((l) => !prev.includes(l))
      if (where === 'account' && remote) {
        try {
          for (const l of added) if (!(await remote.saveLevel(l))) throw new Error('save failed')
          if (added.length) await remote.saveTotal(normalize(next).length * 100)
          return true
        } catch {
          local.save(next)
          return false
        }
      }
      local.save(next)
      return true
    },
    async reset() {
      local.clear()
      if (where === 'account' && remote) await remote.reset().catch(() => undefined)
    },
  }
}
