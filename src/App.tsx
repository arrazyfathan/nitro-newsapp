import { useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Appearance } from 'nitro-ui-renderer'
import { ErrorBoundary } from './core/observability/ErrorBoundary'
import { AppServicesProvider, createNativeAppContainer } from './app/di'
import { RootNavigator } from './app/navigation/RootNavigator'

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
      },
    },
  })
}

export function App() {
  const [container] = useState(() => createNativeAppContainer())
  const [queryClient] = useState(createQueryClient)

  // Today News uses a light editorial monochrome theme; force light appearance so
  // native TextInput (UITextField / EditText) renders crisp black text even when
  // the device is in system Dark Mode.
  useEffect(() => {
    Appearance.setColorScheme('light')
  }, [])

  return (
    <ErrorBoundary
      logger={container.logger.scope('ErrorBoundary')}
      telemetry={container.telemetry}
    >
      <AppServicesProvider container={container}>
        <QueryClientProvider client={queryClient}>
          <RootNavigator />
        </QueryClientProvider>
      </AppServicesProvider>
    </ErrorBoundary>
  )
}
