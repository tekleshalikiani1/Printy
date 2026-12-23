// Pure game state machine (GAME_PLAN.md). No React, no storage: easy to test.
export const LEVELS = 7
export const POINTS_PER_LEVEL = 100

export type Status = 'intro' | 'playing' | 'won' | 'lost' | 'finished'

export interface GameState {
  level: number // 1..7
  status: Status
  completed: number[] // sorted, unique
}

export type Action =
  | { type: 'start' }
  | { type: 'win' }
  | { type: 'lose' }
  | { type: 'retry' }
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'goto'; level: number }
  | { type: 'restart' }
  | { type: 'load'; completed: number[] }

export const initialState: GameState = { level: 1, status: 'intro', completed: [] }

const clampLevel = (n: number) => Math.min(LEVELS, Math.max(1, Math.trunc(n) || 1))
export const normalize = (levels: number[]) => [...new Set(levels.filter((l) => Number.isInteger(l) && l >= 1 && l <= LEVELS))].sort((a, b) => a - b)

export const score = (s: Pick<GameState, 'completed'>) => s.completed.length * POINTS_PER_LEVEL
export const maxScore = LEVELS * POINTS_PER_LEVEL

export function reduce(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'start':
      return s.status === 'intro' || s.status === 'lost' ? { ...s, status: 'playing' } : s
    case 'win':
      if (s.status !== 'playing') return s
      return { ...s, status: 'won', completed: normalize([...s.completed, s.level]) } // replay: set unchanged → no extra points
    case 'lose':
      return s.status === 'playing' ? { ...s, status: 'lost' } : s
    case 'retry':
      return s.status === 'lost' || s.status === 'won' ? { ...s, status: 'playing' } : s
    case 'next':
      if (s.level === LEVELS) return s.status === 'won' || s.completed.length === LEVELS ? { ...s, status: 'finished' } : s
      return { ...s, level: s.level + 1, status: 'intro' }
    case 'prev':
      return { ...s, level: clampLevel(s.status === 'finished' ? LEVELS : s.level - 1), status: 'intro' }
    case 'goto':
      return { ...s, level: clampLevel(a.level), status: 'intro' }
    case 'restart':
      return initialState
    case 'load':
      return { ...s, completed: normalize([...s.completed, ...a.completed]) }
  }
}
