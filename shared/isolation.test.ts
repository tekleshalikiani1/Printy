// GAME_REQUIREMENTS.md G-2/G-3: the game imports nothing from the marketplace or Supabase,
// and only gameRoute.tsx imports the game.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..')
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []))
const imports = (f: string) => [...readFileSync(f, 'utf8').matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1])

describe('game isolation', () => {
  it('game does not import marketplace code or Supabase', () => {
    for (const f of files(join(root, 'src/game'))) {
      for (const i of imports(f)) expect(i, f).not.toMatch(/^@\/|^@shared|supabase|\.\.\/\.\./)
    }
  })
  it('only gameRoute.tsx imports the game', () => {
    const offenders = files(join(root, 'src'))
      .filter((f) => !f.includes('/src/game/') && !f.endsWith('routes/gameRoute.tsx'))
      .filter((f) => imports(f).some((i) => i.includes('/game/') || i.startsWith('@/game')))
    expect(offenders).toEqual([])
  })
})
