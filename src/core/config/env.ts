import { GENERATED_ENV } from './env.generated'

export type DataSourceMode = 'live' | 'mock'

export function getNewsApiKey(): string {
  return GENERATED_ENV.NEWS_API_KEY
}

export function isMockMode(): boolean {
  return GENERATED_ENV.NEWS_API_KEY.trim().length === 0
}

export function getDataSourceMode(): DataSourceMode {
  return isMockMode() ? 'mock' : 'live'
}

export function isDevEnvironment(): boolean {
  return typeof __DEV__ !== 'undefined' ? Boolean(__DEV__) : true
}
