import { createContext, useContext, type ReactNode } from 'react'
import { MmkvStorage } from '../core/storage/MmkvStorage'
import {
  createAppContainer,
  type AppContainer,
  type CreateAppContainerOptions,
} from './container'

export {
  createAppContainer,
  type AppContainer,
  type CreateAppContainerOptions,
} from './container'

/**
 * Production native container wired with Margelo's synchronous nitro-mmkv storage.
 */
export function createNativeAppContainer(
  options: Omit<CreateAppContainerOptions, 'storage'> = {},
): AppContainer {
  return createAppContainer({
    ...options,
    storage: new MmkvStorage(),
  })
}

const AppServicesContext = createContext<AppContainer | null>(null)

export type AppServicesProviderProps = {
  container: AppContainer
  children: ReactNode
}

export function AppServicesProvider({ container, children }: AppServicesProviderProps) {
  return (
    <AppServicesContext.Provider value={container}>
      {children}
    </AppServicesContext.Provider>
  )
}

export function useAppServices(): AppContainer {
  const container = useContext(AppServicesContext)
  if (container === null) {
    throw new Error('useAppServices must be called within an AppServicesProvider')
  }
  return container
}
