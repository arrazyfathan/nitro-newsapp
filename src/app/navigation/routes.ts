import type { Article } from '../../features/home/domain/model/Article'

export type RootStackParamList = {
  HomeTabs: undefined
  Search: undefined
  ArticleDetail: { article: Article }
  DevInspector: undefined
}

export type HomeTabParamList = {
  TopHeadlines: undefined
  Bookmarks: undefined
}
