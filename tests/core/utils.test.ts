import { describe, expect, it } from 'bun:test'
import {
  dateTimeAgo,
  getDayOfWeek,
  getFirstLetterSource,
  sanitizeDisplayText,
  stripHtmlEntities,
} from '../../src/core/utils'

describe('core/utils/date', () => {
  it('returns the full English weekday name for getDayOfWeek', () => {
    expect(getDayOfWeek(new Date(2026, 11, 6))).toBe('Sunday')
    expect(getDayOfWeek(new Date(2026, 11, 7))).toBe('Monday')
    expect(getDayOfWeek(new Date(2026, 11, 11))).toBe('Friday')
  })

  it('formats relative ISO timestamps across seconds, minutes, hours, days, weeks, months, and years', () => {
    const now = Date.parse('2026-06-15T12:00:00Z')

    expect(dateTimeAgo('2026-06-15T11:59:40Z', now)).toBe('Just now')
    expect(dateTimeAgo('2026-06-15T11:59:00Z', now)).toBe('About a minute ago')
    expect(dateTimeAgo('2026-06-15T11:45:00Z', now)).toBe('15 minutes ago')
    expect(dateTimeAgo('2026-06-15T11:00:00Z', now)).toBe('About an hour ago')
    expect(dateTimeAgo('2026-06-15T07:00:00Z', now)).toBe('5 hours ago')
    expect(dateTimeAgo('2026-06-14T10:00:00Z', now)).toBe('Yesterday')
    expect(dateTimeAgo('2026-06-11T12:00:00Z', now)).toBe('4 days ago')
    expect(dateTimeAgo('2026-06-01T12:00:00Z', now)).toBe('2 weeks ago')
    expect(dateTimeAgo('2026-04-10T12:00:00Z', now)).toBe('2 months ago')
    expect(dateTimeAgo('2024-06-15T12:00:00Z', now)).toBe('2 years ago')
  })

  it('returns empty string for empty or invalid timestamps', () => {
    expect(dateTimeAgo('')).toBe('')
    expect(dateTimeAgo('   ')).toBe('')
    expect(dateTimeAgo('not-a-date')).toBe('')
  })
})

describe('core/utils/html', () => {
  it('strips HTML tags, normalizes whitespace, and decodes named and numeric entities', () => {
    const raw =
      '<p>Breaking&nbsp;News &amp; Updates:<br/>&ldquo;NitroUI&rdquo; hits &#35;1 &#x2014; fast &apos;n&apos; native&hellip;</p>'
    expect(stripHtmlEntities(raw)).toBe("Breaking News & Updates: “NitroUI” hits #1 — fast 'n' native…")
  })

  it('handles empty strings and unknown entities gracefully', () => {
    expect(stripHtmlEntities('')).toBe('')
    expect(stripHtmlEntities('Keep &unknown; intact')).toBe('Keep &unknown; intact')
  })
})

describe('core/utils/text', () => {
  it('extracts uppercase first letter for source badges', () => {
    expect(getFirstLetterSource('bbc news')).toBe('B')
    expect(getFirstLetterSource('  The Verge')).toBe('T')
    expect(getFirstLetterSource('   ')).toBe('-')
  })

  it('sanitizes nullable and blank strings with fallbacks', () => {
    expect(sanitizeDisplayText('  Hello World  ', 'Fallback')).toBe('Hello World')
    expect(sanitizeDisplayText('   ', 'Fallback')).toBe('Fallback')
    expect(sanitizeDisplayText(null, 'Fallback')).toBe('Fallback')
    expect(sanitizeDisplayText(undefined)).toBe('')
  })
})
