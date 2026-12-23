// Builds with the real .env.local and scans the client bundle for secrets.
// Fails if any embedded JWT has role service_role or if known secret names appear.
import { execSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
execSync('npx vite build --outDir dist-check --emptyOutDir', { stdio: 'ignore' })
const files = readdirSync('dist-check/assets').filter((f) => f.endsWith('.js'))
const problems = []
let jwts = 0
for (const f of files) {
  const src = readFileSync(`dist-check/assets/${f}`, 'utf8')
  for (const m of src.matchAll(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g)) {
    jwts++
    const role = JSON.parse(Buffer.from(m[0].split('.')[1], 'base64url').toString()).role
    if (role !== 'anon') problems.push(`${f}: JWT with role ${role}`)
  }
  // names of server-only secrets, and real secret-key shapes (supabase-js itself mentions the bare `sb_secret_` prefix)
  for (const bad of ['service_role', 'SUPABASE_SERVICE', 'AI_PROVIDER_API_KEY']) if (src.includes(bad)) problems.push(`${f}: contains "${bad}"`)
  for (const m of src.matchAll(/sb_secret_[A-Za-z0-9_-]{16,}|sk_live_[A-Za-z0-9]{16,}/g)) problems.push(`${f}: secret-shaped key ${m[0].slice(0, 14)}…`)
}
console.log(JSON.stringify({ files: files.length, jwtsFound: jwts, problems }, null, 2))
process.exit(problems.length ? 1 : 0)
