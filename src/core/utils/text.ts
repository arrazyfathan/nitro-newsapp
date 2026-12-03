/**
 * Extracts the uppercase first character of a news source name for the editorial
 * square badge (1:1 with Android Utils.getFirstLetterSource).
 */
export function getFirstLetterSource(source: string): string {
  const trimmed = source.trim()
  if (trimmed.length === 0) return '-'
  return trimmed.charAt(0).toUpperCase()
}

export function sanitizeDisplayText(
  value: string | null | undefined,
  fallback = '',
): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : fallback
}
