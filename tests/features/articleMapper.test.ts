import { describe, expect, test } from 'bun:test'
import {
  mapArticleDtoToDomain,
  mapNewsResponseToArticles,
} from '../../src/features/home/data/mapper/articleMapper'

describe('articleMapper', () => {
  test('maps valid DTOs and defaults nullable fields safely', () => {
    const mapped = mapArticleDtoToDomain({
      source: { id: null, name: 'The Guardian' },
      author: null,
      title: '  Breaking Story  ',
      description: null,
      url: 'https://theguardian.com/story-1',
      urlToImage: null,
      publishedAt: '2026-12-03T10:00:00Z',
      content: null,
    })

    expect(mapped).toEqual({
      id: 'https://theguardian.com/story-1',
      author: '',
      content: '',
      description: '',
      publishedAt: '2026-12-03T10:00:00Z',
      source: { id: '', name: 'The Guardian' },
      title: 'Breaking Story',
      url: 'https://theguardian.com/story-1',
      urlToImage: '',
    })
  })

  test('filters out [Removed] placeholder items and deduplicates by article id', () => {
    const articles = mapNewsResponseToArticles({
      status: 'ok',
      totalResults: 4,
      articles: [
        {
          source: { id: null, name: '[Removed]' },
          title: '[Removed]',
          url: 'https://removed.com',
        },
        {
          source: { id: 'bbc', name: 'BBC News' },
          title: 'Story A',
          url: 'https://bbc.com/a',
        },
        {
          source: { id: 'bbc', name: 'BBC News' },
          title: 'Story A Duplicate',
          url: 'https://bbc.com/a',
        },
        {
          source: null,
          title: '   ',
          url: '   ',
        },
      ],
    })

    expect(articles).toHaveLength(1)
    expect(articles[0]?.title).toBe('Story A')
    expect(articles[0]?.source.name).toBe('BBC News')
  })
})
