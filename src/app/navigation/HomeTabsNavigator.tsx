import { useCallback, useState } from 'react'
import { Image, Text, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import {
  PressableView,
  colors,
  fonts,
  icons,
  radii,
  shadows,
  spacing,
  typography,
} from '../../core/ui'
import { BookmarksScreen } from '../../features/bookmarks/presentation/BookmarksScreen'
import { useBookmarksStore } from '../../features/bookmarks/presentation/store/useBookmarksStore'
import { TopHeadlinesScreen } from '../../features/home/presentation/TopHeadlinesScreen'
import { useAppServices } from '../di'

type ActiveHomeTab = 'TopHeadlines' | 'Bookmarks'

/**
 * Custom floating pill bottom navigation bar matching arrazyfathan/NewsApp's
 * activity_home.xml (250x68 white pill, full corner radius, elevated shadow,
 * News + Bookmark destinations, and black circular count badge) identically
 * across both iOS and Android.
 */
export function HomeTabsNavigator() {
  const insets = useSafeAreaInsets()
  const { logger, telemetry } = useAppServices()
  const { count } = useBookmarksStore()
  const [activeTab, setActiveTab] = useState<ActiveHomeTab>('TopHeadlines')

  const handleSelectTab = useCallback(
    (tab: ActiveHomeTab) => {
      if (tab === activeTab) return
      setActiveTab(tab)
      logger.scope('Navigation').info(`Tab -> ${tab}`)
      telemetry.trackScreenView(tab)
    },
    [activeTab, logger, telemetry],
  )

  const isNewsActive = activeTab === 'TopHeadlines'
  const isBookmarkActive = activeTab === 'Bookmarks'
  const badgeText = count > 99 ? '99+' : String(count)

  return (
    <View layout={{ flex: 1 }} style={{ background: colors.surface }}>
      {/* Active Tab Content */}
      <View layout={{ flex: 1 }}>
        {isNewsActive ? <TopHeadlinesScreen /> : <BookmarksScreen />}
      </View>

      {/* Floating White Pill Bottom Navigation Bar (1:1 with activity_home.xml) */}
      <View
        layout={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: insets.bottom + 16,
          alignItems: 'center',
        }}
      >
        <View
          layout={{
            width: 250,
            height: 68,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: spacing.md,
          }}
          style={{
            background: colors.white,
            cornerRadius: radii.full,
            boxShadow: shadows.floating,
          }}
        >
          {/* News Tab */}
          <PressableView
            onPress={() => handleSelectTab('TopHeadlines')}
            pressScale={0.94}
            layout={{
              flex: 1,
              height: 56,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <View
              layout={{
                width: 44,
                height: 26,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Image
                image={isNewsActive ? icons.homeFilled : icons.home}
                resizeMode="contain"
                layout={{ width: 22, height: 22 }}
                style={{ tintColor: isNewsActive ? colors.black : colors.inkSubtle }}
              />
            </View>
            <Text
              font={isNewsActive ? fonts.notoSemiBold : fonts.notoRegular}
              fontSize={typography.caption}
              color={isNewsActive ? colors.black : colors.inkSubtle}
              layout={{ marginTop: 2 }}
            >
              News
            </Text>
          </PressableView>

          {/* Bookmark Tab */}
          <PressableView
            onPress={() => handleSelectTab('Bookmarks')}
            pressScale={0.94}
            layout={{
              flex: 1,
              height: 56,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <View
              layout={{
                width: 48,
                height: 26,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Image
                image={isBookmarkActive ? icons.bookmarkFilled : icons.bookmark}
                resizeMode="contain"
                layout={{ width: 22, height: 22 }}
                style={{ tintColor: isBookmarkActive ? colors.black : colors.inkSubtle }}
              />

              {count > 0 ? (
                <View
                  layout={{
                    position: 'absolute',
                    top: -4,
                    right: 2,
                    minWidth: 18,
                    height: 18,
                    paddingHorizontal: 4,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                  style={{
                    background: colors.black,
                    cornerRadius: 9,
                  }}
                >
                  <Text
                    font={fonts.notoBold}
                    fontSize={typography.micro}
                    color={colors.white}
                  >
                    {badgeText}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              font={isBookmarkActive ? fonts.notoSemiBold : fonts.notoRegular}
              fontSize={typography.caption}
              color={isBookmarkActive ? colors.black : colors.inkSubtle}
              layout={{ marginTop: 2 }}
            >
              Bookmark
            </Text>
          </PressableView>
        </View>
      </View>
    </View>
  )
}
