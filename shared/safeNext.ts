/** Only same-site paths: "/x" yes; "//evil.com", "/\\evil.com", absolute URLs no (open-redirect guard). */
export const safeNext = (next: string | null, fallback: string) => (next && /^\/(?![/\\])/.test(next) ? next : fallback)
