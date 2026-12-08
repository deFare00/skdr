/** Browser asset prefix. Empty at root (Vercel), or matches NEXT_PUBLIC_BASE_PATH (e.g. /skdr). */
export const PUBLIC_BASE_PATH = (
  process.env.NEXT_PUBLIC_BASE_PATH || ''
).replace(/\/$/, '')
