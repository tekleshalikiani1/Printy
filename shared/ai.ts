// AI design generation: provider abstraction shared by the browser (demo) and the
// `ai-generate` Edge Function (server). Pure TS: no Node, Deno or DOM APIs.

export type DesignStyle = 'geo' | 'soft' | 'bold'

export interface DesignRequest {
  prompt: string
  style: DesignStyle
  /** target aspect from the product's print size */
  widthMm: number
  heightMm: number
  count: number
}

export interface GeneratedDesign {
  mime: 'image/svg+xml' | 'image/png'
  /** SVG markup, or base64 for PNG */
  data: string
  widthPx: number
  heightPx: number
}

export interface AIImageProvider {
  readonly id: string
  /** true when output does not come from an AI model; the UI must say so */
  readonly demo: boolean
  generate(req: DesignRequest): Promise<GeneratedDesign[]>
}

export function validateDesignRequest(r: Partial<DesignRequest>): string | null {
  const p = (r.prompt ?? '').trim()
  if (p.length < 3) return 'ai.promptShort'
  if (p.length > 500) return 'ai.promptLong'
  if (!['geo', 'soft', 'bold'].includes(r.style ?? '')) return 'errors.option'
  if (!(Number(r.widthMm) > 0 && Number(r.heightMm) > 0)) return 'errors.option'
  if (!Number.isInteger(r.count) || r.count! < 1 || r.count! > 4) return 'errors.option'
  return null
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

function rng(seed: number) {
  let x = seed || 1
  return () => {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return (x >>> 0) / 4294967296
  }
}

const PALETTES: Record<DesignStyle, string[][]> = {
  geo: [['#7047EB', '#C8F169', '#1E1E23', '#F4EFE6'], ['#1E1E23', '#C8F169', '#7047EB', '#FFFFFF'], ['#F4EFE6', '#7047EB', '#E9604A', '#1E1E23']],
  soft: [['#EFE9FD', '#B9A6F5', '#F2FBDC', '#53535C'], ['#F7EFE6', '#E8C9B5', '#B9A6F5', '#3A3A44'], ['#F2FBDC', '#C8F169', '#EFE9FD', '#53535C']],
  bold: [['#1E1E23', '#FFDD00', '#00B4D8', '#FF2E88'], ['#FF2E88', '#1E1E23', '#FFDD00', '#FFFFFF'], ['#00B4D8', '#FFFFFF', '#1E1E23', '#FFDD00']],
}

/**
 * Demonstration provider: deterministic geometric compositions seeded by the prompt.
 * It is NOT an AI model and is labelled as such everywhere it is used.
 */
export const demoProvider: AIImageProvider = {
  id: 'demo-geometric',
  demo: true,
  async generate(req) {
    const W = 1200
    const H = Math.round((W * req.heightMm) / req.widthMm)
    return Array.from({ length: req.count }, (_, k) => {
      const r = rng(hash(`${req.prompt}|${req.style}|${k}`))
      const pals = PALETTES[req.style]
      const [bg, a, b, c] = pals[Math.floor(r() * pals.length)]
      const kind = Math.floor(r() * 4)
      const parts: string[] = [`<rect width="${W}" height="${H}" fill="${bg}"/>`]
      if (kind === 0) {
        // sun over layered hills
        parts.push(`<circle cx="${W * (0.3 + r() * 0.4)}" cy="${H * 0.38}" r="${W * (0.16 + r() * 0.1)}" fill="${a}"/>`)
        for (let i = 0; i < 3; i++) {
          const y = H * (0.6 + i * 0.12)
          parts.push(`<path d="M0 ${y} C ${W * 0.3} ${y - H * 0.12 * r()}, ${W * 0.6} ${y + H * 0.1}, ${W} ${y - H * 0.05} V ${H} H 0 Z" fill="${[b, c, a][i]}" opacity="${1 - i * 0.15}"/>`)
        }
      } else if (kind === 1) {
        // mountains
        const peaks = 3 + Math.floor(r() * 3)
        for (let i = 0; i < peaks; i++) {
          const x = (W / peaks) * (i + 0.5) + (r() - 0.5) * 80
          const top = H * (0.25 + r() * 0.3)
          parts.push(`<path d="M${x - W * 0.35} ${H} L${x} ${top} L${x + W * 0.35} ${H} Z" fill="${i % 2 ? b : a}" opacity="0.92"/>`)
        }
        parts.push(`<circle cx="${W * 0.8}" cy="${H * 0.18}" r="${W * 0.06}" fill="${c}"/>`)
      } else if (kind === 2) {
        // dot grid with accent circle
        const step = W / (8 + Math.floor(r() * 6))
        for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) parts.push(`<circle cx="${x}" cy="${y}" r="${step * (0.12 + r() * 0.2)}" fill="${r() > 0.85 ? a : b}"/>`)
        parts.push(`<circle cx="${W / 2}" cy="${H / 2}" r="${Math.min(W, H) * 0.28}" fill="none" stroke="${c}" stroke-width="${W * 0.03}"/>`)
      } else {
        // concentric arches
        for (let i = 6; i > 0; i--) parts.push(`<circle cx="${W / 2}" cy="${H}" r="${(Math.max(W, H) * i) / 7}" fill="${[a, b, c][i % 3]}"/>`)
      }
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${parts.join('')}</svg>`
      return { mime: 'image/svg+xml' as const, data: svg, widthPx: W, heightPx: H }
    })
  },
}
