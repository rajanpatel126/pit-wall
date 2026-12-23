export async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Data unavailable')
  return response.json() as Promise<T>
}
