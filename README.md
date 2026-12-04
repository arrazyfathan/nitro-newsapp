# Today News — NitroUI (iOS & Android)

A 1:1 cross-platform migration of [`arrazyfathan/NewsApp`](https://github.com/arrazyfathan/NewsApp) built with **Margelo NitroUI (`0.3.0`)**, React 19, TypeScript (Hermes-strict), TanStack Query, `nitro-mmkv`, and a custom Nitro v1 native `WebView` module (`WKWebView` / `android.webkit.WebView`).

---

## Features

- **Editorial Splash & Native Navigation**: 500 ms launch screen with live weekday typography (`Playfair Display ExtraBold` + `Noto Sans Display`) transitioning cleanly into native `UITabBarController` (iOS) / `BottomNavigationView` (Android) tabs and native `UINavigationController` / AndroidX Fragment stacks.
- **Paginated Top Headlines (`TopHeadlinesScreen`)**: Recycled native `List` (`UICollectionView` / `RecyclerView`) with precomputed row payloads, shimmer loading skeletons, infinite scroll pagination, pull-to-refresh, floating `"Back to top"` pill, and error/retry states.
- **Real-Time Debounced Search (`SearchScreen`)**: Auto-focused native `TextInput` with clear button, 1000 ms debounce, 4+ character threshold, `AbortSignal` request cancellation, indeterminate black `ProgressBar`, and keyboard-inset-aware scrolling.
- **Offline Bookmarks (`BookmarksScreen`)**: Instant reactive MMKV persistence (`useSyncExternalStore`) synchronized with the native `Bookmark` tab badge, supporting persisted **2-column Grid** and **Linear List** layouts plus one-tap unbookmarking.
- **Native Article Reader (`ArticleDetailScreen`)**: Custom Nitro v1 renderer-native `Modules/WebView` (`WKWebView` on iOS, `android.webkit.WebView` on Android), 70 pt top source bar with scroll-driven elevation shadow, loading bar + telemetry spans, inline error/retry fallback, and animated `54×54` floating Bookmark FAB with `"Article Bookmarked"` toast and 600 ms auto-hide.
- **Pluto-Style In-App Dev Inspector (`__DEV__` only)**: Long-press `"Top News"` in development builds to inspect live redacted HTTP transactions, filtered scoped logs, performance spans (`webview.load`), screen views, and exceptions.
- **Zero-Key Offline Mock Fallback**: Automatically falls back to 25 realistic mock NewsAPI articles when `NEWS_API_KEY` is unset.

---

## Architecture

Feature-sliced Clean Architecture keeping pure TypeScript domain/data/observability logic decoupled from native bindings so desktop `bun test` runs in milliseconds:

```text
NewsApp/
├── Modules/
│   └── WebView/                # Custom Nitro v1 native view (WKWebView + Android WebView)
├── src/
│   ├── app/                    # Pure TS DI container, React DI provider, native navigators
│   ├── assets/                 # 8 Playfair/Noto .ttf fonts, app logo, fallback image, 11 SVGs
│   ├── core/
│   │   ├── config/             # Constants & env loader (synced from .env.local / .env)
│   │   ├── network/            # Typed HttpClient, interceptors, retry, AppError, mock fixtures
│   │   ├── observability/      # Structured Logger (redaction + ring buffer), Telemetry, ErrorBoundary
│   │   ├── storage/            # KeyValueStorage, MmkvStorage, PreferencesStore
│   │   ├── ui/                 # Monochrome theme tokens, fonts, icons, ImageLoader LRU cache, reusable views
│   │   └── utils/              # Relative dates, HTML entity stripping, text helpers
│   └── features/
│       ├── splash/             # SplashScreen
│       ├── home/               # DTOs, mappers, TopHeadlines repo/usecase/hook/screen
│       ├── bookmarks/          # MMKV repo, use cases, useBookmarksStore, Grid/List cards & screen
│       ├── search/             # /v2/everything data source, repo, usecase, debounced hook & screen
│       ├── detail/             # NativeWebView wrapper & ArticleDetailScreen
│       └── devtools/           # __DEV__ Pluto-style DevInspectorScreen
├── tests/                      # Bun unit & integration tests (pure TS, zero native bridge needed)
├── e2e/                        # Maestro cross-platform E2E YAML flows
├── ios/                        # Native iOS Xcode project (com.arrazyfathan.nitronewsapp)
└── android/                    # Native Android Gradle project (com.arrazyfathan.nitronewsapp)
```

---

## Getting Started

### Prerequisites

- **Bun** `>= 1.2`
- **iOS**: macOS + Xcode (`xcrun xcodebuild`, iOS Simulator)
- **Android**: JDK 17 + Android SDK (`ANDROID_HOME`)

### Setup

1. Install dependencies & run Nitrogen/NitroUI native preparation:
   ```bash
   bun install
   ```
2. *(Optional)* Configure a live [NewsAPI](https://newsapi.org/) key (leave empty to use built-in mock data):
   ```bash
   cp .env.example .env.local
   # Edit .env.local and set NEWS_API_KEY=your_key_here
   ```
3. Start the Metro-free NitroUI dev server:
   ```bash
   bun run start
   # Press 'i' for iOS Simulator or 'a' for Android Emulator
   ```

---

## Scripts & Verification

| Command | Description |
| --- | --- |
| `bun run sync-env` | Syncs `.env` / `.env.local` → gitignored `src/core/config/env.generated.ts` |
| `bun run typecheck` | Hermes-strict TypeScript check (`tsconfig.json`) |
| `bun run typecheck:test` | Bun test TypeScript check (`tsconfig.test.json`) |
| `bun test` | Runs all unit & integration tests under `tests/` |
| `bun run ios` | Builds and launches the iOS app (`--build-only` to compile without launching) |
| `bun run android` | Builds and launches the Android app (`--build-only` to compile without launching) |
| `maestro test e2e/flows/` | Runs cross-platform Maestro E2E UI flows (see [`e2e/README.md`](e2e/README.md)) |

### Troubleshooting Notes

- **Android JDK version**: Gradle 8.13 requires **JDK 17** (e.g. `export JAVA_HOME=$(/usr/libexec/java_home -v 17)`). If `ANDROID_SDK_ROOT` differs in casing from `ANDROID_HOME`, run `unset ANDROID_SDK_ROOT`.
- **iOS stale Clang module cache**: If you add/edit a custom Nitro native module and `xcodebuild` reports duplicate `.pcm` modules under `.nitro/ios/ModuleCache.noindex/`, clear it with `rm -rf .nitro/ios`.
