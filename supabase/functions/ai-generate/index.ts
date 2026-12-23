// Edge Function: AI design generation behind a provider abstraction (ARCHITECTURE.md §3.2).
// Deploy: supabase functions deploy ai-generate
// Secrets (server-side only): AI_PROVIDER, AI_PROVIDER_API_KEY. Without them the demo
// provider answers and the response says demo: true. Not deployed or run in this repo yet.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { demoProvider, validateDesignRequest, type AIImageProvider, type DesignRequest } from '../../../shared/ai.ts'

/** Placeholder for a real provider; implement generate() against its API when chosen (PRD Q5). */
function externalProvider(name: string, apiKey: string): AIImageProvider {
  return {
    id: name,
    demo: false,
    async generate() {
      void apiKey
      throw new Error(`AI provider "${name}" is configured but not implemented yet`)
    },
  }
}

function pickProvider(): AIImageProvider {
  const name = Deno.env.get('AI_PROVIDER')
  const key = Deno.env.get('AI_PROVIDER_API_KEY')
  return name && key ? externalProvider(name, key) : demoProvider
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type, apikey, x-client-info' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return json({})
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  // Identify the caller with their own JWT (RLS applies); never trust a user id from the body.
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data: auth } = await sb.auth.getUser()
  if (!auth.user) return json({ error: 'sign in required' }, 401)

  const body = (await req.json().catch(() => ({}))) as Partial<DesignRequest>
  const invalid = validateDesignRequest(body)
  if (invalid) return json({ error: invalid }, 400)

  const provider = pickProvider()
  if (!provider.demo) {
    // Real generation is an AI Premium feature (50 GEL/month).
    const { data: sub } = await sb.from('subscriptions').select('status').eq('status', 'active').maybeSingle()
    if (!sub) return json({ error: 'AI Premium subscription required' }, 402)
  }

  try {
    const designs = await provider.generate(body as DesignRequest)
    return json({ provider: provider.id, demo: provider.demo, designs })
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'generation failed' }, 502)
  }
})
