export const PROJECT_ID_PATTERN = /^[a-zA-Z0-9_-]{2,80}$/

export function jsonResponse(
  body: unknown,
  status: number = 200,
  extraHeaders?: Record<string, string>,
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v)
    }
  }
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Cache-Control', 'no-store')
  return new Response(JSON.stringify(body), { status, headers })
}

export async function readJsonBody(
  request: Request,
  maxBytes: number = 64 * 1024,
): Promise<
  | { readonly ok: true; readonly data: unknown }
  | { readonly ok: false; readonly status: number; readonly error: string }
> {
  const raw = await request.text()
  const byteLength = new TextEncoder().encode(raw).byteLength
  if (byteLength > maxBytes) {
    return { ok: false, status: 413, error: 'リクエストサイズが上限を超えています。' }
  }
  try {
    return { ok: true, data: JSON.parse(raw) as unknown }
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON body' }
  }
}
