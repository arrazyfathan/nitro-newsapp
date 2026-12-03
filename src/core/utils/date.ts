const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const

const SECOND_MS = 1000
const MINUTE_MS = 60 * SECOND_MS
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
const WEEK_MS = 7 * DAY_MS
const MONTH_MS = 30 * DAY_MS
const YEAR_MS = 365 * DAY_MS

/**
 * Returns the full English weekday name for the splash screen (1:1 with Android Utils.getDayOfWeek).
 */
export function getDayOfWeek(date: Date = new Date()): string {
  return DAYS_OF_WEEK[date.getDay()] ?? 'Today'
}

function capitalizeFirst(value: string): string {
  if (value.length === 0) return value
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/**
 * Formats an ISO-8601 timestamp into a capitalized relative time string
 * matching Android's TimeAgo.using(ms).replaceFirstChar { it.uppercaseChar() }.
 */
export function dateTimeAgo(isoDate: string, nowMs: number = Date.now()): string {
  const trimmed = isoDate.trim()
  if (trimmed.length === 0) return ''

  const parsedMs = Date.parse(trimmed)
  if (!Number.isFinite(parsedMs)) return ''

  const diffMs = Math.max(0, nowMs - parsedMs)

  let label: string
  if (diffMs < 45 * SECOND_MS) {
    label = 'just now'
  } else if (diffMs < 90 * SECOND_MS) {
    label = 'about a minute ago'
  } else if (diffMs < 45 * MINUTE_MS) {
    const minutes = Math.round(diffMs / MINUTE_MS)
    label = `${minutes} minutes ago`
  } else if (diffMs < 90 * MINUTE_MS) {
    label = 'about an hour ago'
  } else if (diffMs < 24 * HOUR_MS) {
    const hours = Math.round(diffMs / HOUR_MS)
    label = hours === 1 ? 'about an hour ago' : `${hours} hours ago`
  } else if (diffMs < 42 * HOUR_MS) {
    label = 'yesterday'
  } else if (diffMs < 7 * DAY_MS) {
    const days = Math.round(diffMs / DAY_MS)
    label = `${days} days ago`
  } else if (diffMs < 30 * DAY_MS) {
    const weeks = Math.round(diffMs / WEEK_MS)
    label = weeks <= 1 ? '1 week ago' : `${weeks} weeks ago`
  } else if (diffMs < 365 * DAY_MS) {
    const months = Math.max(1, Math.round(diffMs / MONTH_MS))
    label = months === 1 ? 'about a month ago' : `${months} months ago`
  } else {
    const years = Math.max(1, Math.round(diffMs / YEAR_MS))
    label = years === 1 ? 'about a year ago' : `${years} years ago`
  }

  return capitalizeFirst(label)
}
