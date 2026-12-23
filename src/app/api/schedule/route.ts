import { seasonRoute } from '@/lib/upstream'
import { getSchedule } from '@/lib/schedule'

export const GET = seasonRoute(getSchedule)
