import { Platform } from 'nitro-ui-core'
import { createBottomTabNavigator } from 'nitro-ui-navigation'
import { icons } from '../../core/ui'
import { BookmarksScreen } from '../../features/bookmarks/presentation/BookmarksScreen'
import { useBookmarksStore } from '../../features/bookmarks/presentation/store/useBookmarksStore'
import { TopHeadlinesScreen } from '../../features/home/presentation/TopHeadlinesScreen'
import type { HomeTabParamList } from './routes'

const Tab = createBottomTabNavigator<HomeTabParamList>()

/**
 * Native bottom tab navigator mirroring HomeActivity's 2 destinations
 * (News + Bookmark) with live bookmark count badge on the native tab bar.
 */
export function HomeTabsNavigator() {
  const { count } = useBookmarksStore()

  return (
    <Tab.Navigator initialRouteName="TopHeadlines">
      <Tab.Screen
        name="TopHeadlines"
        component={TopHeadlinesScreen}
        options={{
          title: 'News',
          tabBarIcon: Platform.select({
            ios: { sfSymbol: 'house' },
            android: icons.home,
          }),
        }}
      />
      <Tab.Screen
        name="Bookmarks"
        component={BookmarksScreen}
        options={{
          title: 'Bookmark',
          tabBarIcon: Platform.select({
            ios: { sfSymbol: 'bookmark' },
            android: icons.bookmark,
          }),
          tabBarBadge: count > 0 ? count : undefined,
        }}
      />
    </Tab.Navigator>
  )
}
