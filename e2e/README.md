# Maestro E2E Test Suite

End-to-end UI flows for **Today News** (`com.arrazyfathan.nitronewsapp`) on both iOS Simulator and Android Emulator.

## Prerequisites

1. Install Maestro CLI:
   ```bash
   curl -Ls "https://get.maestro.mobile.dev" | bash
   ```
2. Boot an iOS Simulator or Android Emulator and install the debug build:
   ```bash
   bun run ios      # or: bun run android
   ```
   *(Works out of the box in both Live NewsAPI mode and offline Mock mode when `NEWS_API_KEY` is unset.)*

## Running Flows

Run the entire suite:
```bash
maestro test e2e/flows/
```

Run a single flow:
```bash
maestro test e2e/flows/01_splash_and_headlines.yaml
maestro test e2e/flows/02_search_news.yaml
maestro test e2e/flows/03_detail_and_bookmarks.yaml
```

## Coverage

| Flow | Verifies |
| --- | --- |
| `01_splash_and_headlines.yaml` | 500ms Splash → `Top News`, native bottom tabs, pagination scroll, `"Back to top"` pill |
| `02_search_news.yaml` | `Search News` navigation, `< 4` char guard, 1000ms debounced query, back navigation |
| `03_detail_and_bookmarks.yaml` | Empty Bookmarks state, opening `ArticleDetail`, floating Bookmark FAB + `"Article Bookmarked"` toast, MMKV persistence in `Bookmarked` tab |
