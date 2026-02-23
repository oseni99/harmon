export function json(data: unknown, init?: ResponseInit) {
  const headers = new Headers(init?.headers)
  headers.set('content-type', 'application/json; charset=utf-8')

  return new Response(JSON.stringify(data), {
    ...init,
    headers,
  })
}

export function jsonError(message: string, status = 500, extras?: Record<string, unknown>) {
  return json(
    {
      error: message,
      ...(extras ?? {}),
    },
    { status },
  )
}

