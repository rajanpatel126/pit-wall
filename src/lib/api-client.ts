export class ApiError extends Error {
  constructor(readonly status: number) { super('Data unavailable') }
}

export async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) })
  if (!response.ok) throw new ApiError(response.status)
  return response.json() as Promise<T>
}
