export type SourceDto = {
  id?: string | null
  name?: string | null
}

export type ArticleDto = {
  source?: SourceDto | null
  author?: string | null
  title?: string | null
  description?: string | null
  url?: string | null
  urlToImage?: string | null
  publishedAt?: string | null
  content?: string | null
}

export type NewsResponseDto = {
  status?: string
  totalResults?: number
  articles?: ArticleDto[] | null
}
