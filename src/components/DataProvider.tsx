'use client'

import { SWRConfig } from 'swr'
import { ApiError } from '@/lib/api-client'

const config = {
  errorRetryCount: 2,
  dedupingInterval: 10_000,
  shouldRetryOnError: (error: unknown) => !(error instanceof ApiError) || error.status === 408 || error.status === 429 || error.status >= 500,
}

export default function DataProvider({ children }: { children: React.ReactNode }) {
  return <SWRConfig value={config}>{children}</SWRConfig>
}
