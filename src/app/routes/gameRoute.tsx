// The only file outside src/game that references the game (GAME_REQUIREMENTS.md §8).
// It injects the Supabase-backed progress store, so the game itself never imports Supabase.
import { lazy, Suspense } from 'react'
import type { RouteObject } from 'react-router-dom'
import type { RemoteProgress } from '@/game/progress'
import { supabase } from '@/lib/supabase'

const GameRoot = lazy(() => import('@/game/GameRoot'))

async function userId() {
  const { data } = await supabase!.auth.getSession()
  return data.session?.user.id ?? null
}

const remote: RemoteProgress | undefined = supabase
  ? {
      async load() {
        if (!(await userId())) return null // guest: progress stays in localStorage
        const { data, error } = await supabase!.from('game_progress').select('level').eq('best_score', 100)
        if (error) throw error
        return data.map((r) => r.level as number)
      },
      async saveLevel(level) {
        // completed level = 3 stars / 100 points; save_game_level keeps the best result per level
        const { error } = await supabase!.rpc('save_game_level', { p_level: level, p_stars: 3, p_score: 100 })
        return !error
      },
      async saveTotal(totalScore) {
        const uid = await userId()
        if (!uid) return
        const { data } = await supabase!.from('game_sessions').select('id').eq('user_id', uid).order('started_at', { ascending: false }).limit(1).maybeSingle()
        const finished = totalScore === 700 ? new Date().toISOString() : null
        if (data) await supabase!.from('game_sessions').update({ total_score: totalScore, finished_at: finished }).eq('id', data.id)
        else await supabase!.from('game_sessions').insert({ user_id: uid, total_score: totalScore, finished_at: finished })
      },
      async reset() {
        const uid = await userId()
        if (!uid) return
        await supabase!.from('game_progress').delete().eq('user_id', uid)
        await supabase!.from('game_sessions').insert({ user_id: uid, total_score: 0 })
      },
    }
  : undefined

export const gameRoute: RouteObject = {
  path: '/game/*',
  element: (
    <Suspense fallback={null}>
      <GameRoot remote={remote} />
    </Suspense>
  ),
}
