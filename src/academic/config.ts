// Academic presentation layer (PRODUCT.md). Off unless VITE_ACADEMIC_MODE=true at build time.
export const ACADEMIC_MODE = import.meta.env.VITE_ACADEMIC_MODE === 'true'
export const GAME_ENABLED = import.meta.env.VITE_ENABLE_GAME !== 'false'
export const GRANT_AMOUNT_TETRI = 2_500_000 // 25,000 GEL
