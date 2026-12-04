import { useCallback, useEffect, useRef, useState } from 'react'
import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'
import { APP_CONSTANTS } from '../../core/config/constants'
import { isDevEnvironment } from '../../core/config/env'
import { ToastBanner } from '../../core/ui'
import { ArticleDetailScreen } from '../../features/detail/presentation/ArticleDetailScreen'
import { DevInspectorScreen } from '../../features/devtools/presentation/DevInspectorScreen'
import { SearchScreen } from '../../features/search/presentation/SearchScreen'
import { SplashScreen } from '../../features/splash/presentation/SplashScreen'
import { useAppServices } from '../di'
import { HomeTabsNavigator } from './HomeTabsNavigator'
import type { RootStackParamList } from './routes'

const Stack = createStackNavigator<RootStackParamList>()

type NavStateNode = {
  index?: number
  routes?: Array<{ name: string; state?: NavStateNode }>
}

function getActiveRouteName(state: NavStateNode | undefined): string | undefined {
  if (!state?.routes || state.routes.length === 0) return undefined
  const active = state.routes[state.index ?? state.routes.length - 1]
  if (!active) return undefined
  if (active.state) {
    return getActiveRouteName(active.state) ?? active.name
  }
  return active.name
}

export function RootNavigator() {
  const { telemetry, logger } = useAppServices()
  const navLogger = useRef(logger.scope('Navigation')).current
  const lastRouteRef = useRef<string | undefined>(undefined)

  const [showSplash, setShowSplash] = useState(true)
  const [backArmed, setBackArmed] = useState(false)
  const [exitToast, setExitToast] = useState<string | null>(null)
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    navLogger.info('Screen -> Splash')
    telemetry.trackScreenView('Splash')
  }, [navLogger, telemetry])

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        clearTimeout(exitTimerRef.current)
      }
    }
  }, [])

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false)
    lastRouteRef.current = 'TopHeadlines'
    navLogger.info('Screen -> TopHeadlines')
    telemetry.trackScreenView('TopHeadlines')
  }, [navLogger, telemetry])

  const handleStateChange = useCallback(
    (state: NavStateNode | undefined) => {
      const routeName = getActiveRouteName(state)
      if (!routeName || routeName === lastRouteRef.current) return
      lastRouteRef.current = routeName
      navLogger.info(`Screen -> ${routeName}`)
      telemetry.trackScreenView(routeName)
    },
    [navLogger, telemetry],
  )

  const handleFirstBackPress = useCallback(() => {
    setBackArmed(true)
    setExitToast('Press back again to exit')
    if (exitTimerRef.current !== null) {
      clearTimeout(exitTimerRef.current)
    }
    exitTimerRef.current = setTimeout(() => {
      setBackArmed(false)
      setExitToast(null)
    }, APP_CONSTANTS.DOUBLE_BACK_EXIT_MS)
  }, [])

  if (showSplash) {
    return <SplashScreen onFinish={handleSplashFinish} />
  }

  return (
    <View layout={{ flex: 1 }}>
      <NavigationContainer onStateChange={handleStateChange}>
        <Stack.Navigator
          initialRouteName="HomeTabs"
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen
            name="HomeTabs"
            component={HomeTabsNavigator}
            options={{
              // Intercept first Android Back press to warn; disarm interception while armed so second press exits natively.
              onAndroidBackPress: backArmed ? undefined : handleFirstBackPress,
            }}
          />
          <Stack.Screen name="Search" component={SearchScreen} />
          <Stack.Screen name="ArticleDetail" component={ArticleDetailScreen} />
          {isDevEnvironment() ? (
            <Stack.Screen
              name="DevInspector"
              component={DevInspectorScreen}
              options={{ presentation: 'modal' }}
            />
          ) : null}
        </Stack.Navigator>
      </NavigationContainer>

      <ToastBanner message={exitToast} bottomOffset={96} />
    </View>
  )
}
