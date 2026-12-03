import type { BoxShadow } from 'nitro-ui-renderer'

/**
 * Editorial monochrome design tokens migrated 1:1 from arrazyfathan/NewsApp.
 * Colors use NitroUI packed 0xRRGGBBAA integers (last byte = alpha).
 */
export const colors = {
  black: 0x000000ff,
  white: 0xffffffff,
  inkPrimary: 0x131313ff,
  inkBody: 0x272727ff,
  inkMuted: 0x595959ff,
  inkSubtle: 0x6c6c6cff,
  badgeBg: 0x191616ff,
  surface: 0xffffffff,
  surfaceSubtle: 0xf4f4f4ff,
  surfaceInput: 0xf2f2f2ff,
  divider: 0xe5e5e5ff,
  borderSubtle: 0xdcdcdcff,
  shimmerBase: 0xe8e8e8ff,
  toastBg: 0x191616ee,
  statusSuccess: 0x1b7a3dff,
  statusWarn: 0xb76e00ff,
  statusError: 0xc62828ff,
  statusInfo: 0x1565c0ff,
  transparent: 0x00000000,
} as const

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const

export const radii = {
  sm: 8,
  md: 10,
  lg: 16,
  pill: 50,
  full: 100,
} as const

export const shadows: Record<'card' | 'floating' | 'header', readonly BoxShadow[]> = {
  card: [
    {
      offsetX: 0,
      offsetY: 2,
      blurRadius: 8,
      color: 0x0000001a,
    },
  ],
  floating: [
    {
      offsetX: 0,
      offsetY: 6,
      blurRadius: 16,
      color: 0x0000002e,
    },
  ],
  header: [
    {
      offsetX: 0,
      offsetY: 4,
      blurRadius: 10,
      color: 0x00000018,
    },
  ],
}

export const typography = {
  splashDay: 28,
  appBarTitle: 24,
  articleTitle: 16,
  bookmarkTitle: 14,
  body: 14,
  sourceName: 14,
  sourceInitial: 16,
  meta: 12,
  caption: 11,
  micro: 10,
} as const
