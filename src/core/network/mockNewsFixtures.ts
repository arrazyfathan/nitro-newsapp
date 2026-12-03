export type MockSourceDto = {
  id: string | null
  name: string | null
}

export type MockArticleDto = {
  source: MockSourceDto | null
  author: string | null
  title: string | null
  description: string | null
  url: string | null
  urlToImage: string | null
  publishedAt: string | null
  content: string | null
}

export type MockNewsResponseDto = {
  status: string
  totalResults: number
  articles: MockArticleDto[]
}

const HOUR_MS = 60 * 60 * 1000

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * HOUR_MS).toISOString()
}

function buildFixtures(): MockArticleDto[] {
  return [
    {
      source: { id: 'the-guardian', name: 'The Guardian' },
      author: 'Elena Vance',
      title: 'Global Central Banks Signal Coordinated Shift Toward Digital Settlement Rails',
      description:
        'Finance ministers and central bank governors outlined a multi-year roadmap for instant cross-border settlement, promising lower friction for global trade.',
      url: 'https://www.theguardian.com/business',
      urlToImage: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=600&q=80',
      publishedAt: hoursAgoIso(1),
      content:
        'Central banks across Europe, Asia, and North America published joint technical principles for instant cross-border settlement.',
    },
    {
      source: { id: 'techcrunch', name: 'TechCrunch' },
      author: 'Marcus Chen',
      title: 'Native Mobile Renderers Push 120Hz Layouts With Synchronous Main-Thread Binding',
      description:
        'A new wave of native UI frameworks skips asynchronous bridge serialization entirely, unlocking zero-flicker scrolling lists on iOS and Android.',
      url: 'https://techcrunch.com',
      urlToImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&q=80',
      publishedAt: hoursAgoIso(2),
      content:
        'Developers building cross-platform mobile apps are increasingly adopting direct native bindings for high-frame-rate feeds.',
    },
    {
      source: { id: 'reuters', name: 'Reuters' },
      author: 'Priya Nair',
      title: 'Tech Stocks Steady as Chipmakers Forecast Stronger Edge AI Demand',
      description:
        'Semiconductor leaders reported surging orders for low-power mobile neural processors designed to run inference locally on smartphones.',
      url: 'https://www.reuters.com/technology/',
      urlToImage: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=600&q=80',
      publishedAt: hoursAgoIso(3),
      content:
        'Quarterly guidance from major silicon designers beat consensus estimates on the back of on-device inference.',
    },
    {
      source: { id: 'bbc-news', name: 'BBC News' },
      author: 'Hannah Abbott',
      title: 'Deep-Ocean Observatories Capture Rare Bioluminescent Ecosystems Off Pacific Ridge',
      description:
        'Autonomous submersibles mapped previously uncharted hydrothermal vents teeming with species adapted to extreme pressure and darkness.',
      url: 'https://www.bbc.com/news/science_and_environment',
      urlToImage: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=600&q=80',
      publishedAt: hoursAgoIso(4),
      content:
        'Marine biologists spent six weeks collecting high-resolution imagery along the eastern Pacific ridge.',
    },
    {
      source: { id: 'the-verge', name: 'The Verge' },
      author: 'David Park',
      title: 'Next-Generation Solid-State Batteries Enter Commercial Pilot Testing for EVs',
      description:
        'Automakers announced a 1,000-vehicle pilot fleet using solid-state cells rated for 12-minute fast charging and higher cold-weather range.',
      url: 'https://www.theverge.com/transportation',
      urlToImage: 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=600&q=80',
      publishedAt: hoursAgoIso(5),
      content:
        'Pilot testing will track thermal stability and real-world degradation over two winters.',
    },
    {
      source: { id: 'bloomberg', name: 'Bloomberg' },
      author: 'Claire Bennett',
      title: 'Grid-Scale Battery Storage Surpasses Forecast Across Sunbelt Utility Networks',
      description:
        'Utilities deployed record megawatt-hours of lithium-iron-phosphate storage this quarter, smoothing evening peak electricity prices.',
      url: 'https://www.bloomberg.com/energy',
      urlToImage: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?w=600&q=80',
      publishedAt: hoursAgoIso(6),
      content:
        'Falling pack costs and faster interconnection approvals drove record utility-scale battery installations.',
    },
    {
      source: { id: 'espn', name: 'ESPN' },
      author: 'Lucas Romero',
      title: 'Tactical Press Evolution Reshapes European Football Midfield Play This Season',
      description:
        'Data analysts highlight how hybrid full-backs and high-line rotations have transformed chance creation across top domestic leagues.',
      url: 'https://www.espn.com/soccer/',
      urlToImage: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&q=80',
      publishedAt: hoursAgoIso(7),
      content:
        'Tracking data reveals a 14 percent jump in high turnovers leading to shots within eight seconds.',
    },
    {
      source: { id: 'wired', name: 'Wired' },
      author: 'Sora Takahashi',
      title: 'Why Offline-First Local Storage Is Making a Quiet Comeback in Mobile Apps',
      description:
        'Synchronous key-value engines and local SQLite caches eliminate loading spinners and keep reading apps responsive on flights and subways.',
      url: 'https://www.wired.com',
      urlToImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&q=80',
      publishedAt: hoursAgoIso(9),
      content:
        'Engineers are pairing local-first persistence with background revalidation to deliver instant startup times.',
    },
    {
      source: { id: 'new-york-times', name: 'New York Times' },
      author: 'Arthur Pendelton',
      title: 'Inside the Revival of Independent Print-Inspired Digital Journalism',
      description:
        'Reader-funded newsrooms are pairing serif editorial typography with distraction-free mobile layouts to win back daily reading habits.',
      url: 'https://www.nytimes.com',
      urlToImage: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=600&q=80',
      publishedAt: hoursAgoIso(11),
      content:
        'Classic print hierarchy and calm monochrome palettes are resonating with mobile subscribers fatigued by algorithmic feeds.',
    },
    {
      source: { id: 'ars-technica', name: 'Ars Technica' },
      author: 'Kenji Sato',
      title: 'Space Telescopes Confirm Water Vapor Signatures on Temperate Exoplanet',
      description:
        'Spectroscopic readings from multiple orbital passes revealed clear atmospheric absorption bands around a nearby red dwarf system.',
      url: 'https://arstechnica.com/space/',
      urlToImage: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=600&q=80',
      publishedAt: hoursAgoIso(13),
      content:
        'Astronomers plan follow-up infrared observations early next year to measure cloud composition.',
    },
    {
      source: { id: 'financial-times', name: 'Financial Times' },
      author: 'Nadia Al-Mansoor',
      title: 'Southeast Asian FinTech Hubs Lead Mobile Instant-Payment Adoption Globally',
      description:
        'QR-code interoperability across ASEAN corridors processed billions in cross-border retail transactions over the past twelve months.',
      url: 'https://www.ft.com',
      urlToImage: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&q=80',
      publishedAt: hoursAgoIso(16),
      content:
        'Regional payment linkages have cut tourist and SME settlement fees dramatically across borders.',
    },
    {
      source: { id: 'nature', name: 'Nature' },
      author: 'Dr. Mei Lin',
      title: 'Protein Design Models Accelerate Targeted Enzyme Discovery for Plastic Recycling',
      description:
        'Laboratory trials confirmed engineered enzymes break down PET polymers three times faster at ambient industrial temperatures.',
      url: 'https://www.nature.com',
      urlToImage: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=600&q=80',
      publishedAt: hoursAgoIso(19),
      content:
        'Researchers combined generative structure prediction with high-throughput robotic screening.',
    },
    {
      source: { id: 'the-guardian', name: 'The Guardian' },
      author: 'Oliver Grant',
      title: 'European Rail Operators Expand Overnight Sleeper Routes Between Major Capitals',
      description:
        'New low-noise sleeper carriages connect twelve additional cities as travelers favor direct overnight trains over short-haul flights.',
      url: 'https://www.theguardian.com/travel',
      urlToImage: 'https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=600&q=80',
      publishedAt: hoursAgoIso(22),
      content:
        'Ticket reservations for summer sleeper routes have doubled year over year.',
    },
    {
      source: { id: 'techcrunch', name: 'TechCrunch' },
      author: 'Rina Patel',
      title: 'Open-Source Observability Standards Simplify Mobile Crash and Latency Tracing',
      description:
        'Teams are adopting unified trace schemas linking mobile HTTP timings directly to backend distributed spans.',
      url: 'https://techcrunch.com/category/apps/',
      urlToImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&q=80',
      publishedAt: hoursAgoIso(26),
      content:
        'Structured logs and client-side latency histograms help catch regressions before release.',
    },
    {
      source: { id: 'bbc-news', name: 'BBC News' },
      author: 'Liam O’Connor',
      title: 'Urban Timber Skyscrapers Gain Ground as Cities Tighten Embodied Carbon Rules',
      description:
        'Cross-laminated timber towers are cutting structural emissions in half while speeding up modular on-site assembly.',
      url: 'https://www.bbc.com/news',
      urlToImage: 'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=600&q=80',
      publishedAt: hoursAgoIso(30),
      content:
        'Municipal building codes across Europe and North America now approve mass-timber structures up to 18 stories.',
    },
    {
      source: { id: 'reuters', name: 'Reuters' },
      author: 'Sofia Morales',
      title: 'Coffee Growers Turn to Shade-Grown Agroforestry to Protect Yields From Heat',
      description:
        'Cooperatives across Colombia and Indonesia report steadier bean quality and healthier soils under mixed canopy cultivation.',
      url: 'https://www.reuters.com',
      urlToImage: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=600&q=80',
      publishedAt: hoursAgoIso(36),
      content:
        'Agronomists note shade canopies reduce leaf temperatures by up to 4 degrees Celsius during dry spells.',
    },
    {
      source: { id: 'the-verge', name: 'The Verge' },
      author: 'Alex Rivera',
      title: 'Audio Engineers Rethink Spatial Sound Mixing for Everyday Wireless Earbuds',
      description:
        'Head-tracking calibration and lower-latency codecs are bringing studio-grade spatial clarity to commuter headphones.',
      url: 'https://www.theverge.com/tech',
      urlToImage: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80',
      publishedAt: hoursAgoIso(42),
      content:
        'Listeners can now toggle natural room acoustics without losing vocal intelligibility in podcasts.',
    },
    {
      source: { id: 'bloomberg', name: 'Bloomberg' },
      author: 'Daniel Cho',
      title: 'Global Shipping Corridors Trial Wind-Assisted Rotor Sails to Cut Fuel Burn',
      description:
        'Bulk carriers retrofitted with vertical composite rotors logged double-digit fuel savings on trans-oceanic crossings.',
      url: 'https://www.bloomberg.com',
      urlToImage: 'https://images.unsplash.com/photo-1494412574643-ff11b0a5c1c3?w=600&q=80',
      publishedAt: hoursAgoIso(48),
      content:
        'Maritime operators view wind-assisted propulsion as an immediate retrofit ahead of stricter 2030 emissions caps.',
    },
    {
      source: { id: 'wired', name: 'Wired' },
      author: 'Maya Krishnan',
      title: 'How Static Bytecode Compilers Are Shrinking Mobile App Cold-Start Times',
      description:
        'Compiling runtime hot paths ahead of time trims hundreds of milliseconds off launch latency on mid-range Android handsets.',
      url: 'https://www.wired.com/category/science/',
      urlToImage: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&q=80',
      publishedAt: hoursAgoIso(56),
      content:
        'Benchmark suites show dramatic improvements in time-to-interactive when JavaScript engines emit native machine code.',
    },
    {
      source: { id: 'espn', name: 'ESPN' },
      author: 'Toby Freeman',
      title: 'Grand Tour Cycling Teams Embrace Real-Time Aerodynamic Telemetry in Training',
      description:
        'Handlebar-mounted pitot sensors measure drag coefficients live on mountain descents, replacing costly wind-tunnel bookings.',
      url: 'https://www.espn.com',
      urlToImage: 'https://images.unsplash.com/photo-1541625602330-2277a4c46182?w=600&q=80',
      publishedAt: hoursAgoIso(64),
      content:
        'Coaches use live CdA feedback to optimize rider posture over multi-hour endurance stages.',
    },
    {
      source: { id: 'new-york-times', name: 'New York Times' },
      author: 'Clara Lindqvist',
      title: 'Public Libraries Reimagine Community Spaces With Maker Labs and Quiet Reading Rooms',
      description:
        'Foot traffic at renovated municipal libraries hit a decade high as cities invest in digital literacy and restorative civic spaces.',
      url: 'https://www.nytimes.com/section/arts',
      urlToImage: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=600&q=80',
      publishedAt: hoursAgoIso(72),
      content:
        'Architects are pairing sunlit reading halls with soundproof podcasting booths and repair cafes.',
    },
    {
      source: { id: 'ars-technica', name: 'Ars Technica' },
      author: 'Samira Haddad',
      title: 'Next-Gen Wi-Fi Mesh Standards Deliver Deterministic Low Latency for Home Studios',
      description:
        'Multi-link operation lets compatible routers split packets across 5GHz and 6GHz bands simultaneously to eliminate jitter.',
      url: 'https://arstechnica.com',
      urlToImage: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&q=80',
      publishedAt: hoursAgoIso(84),
      content:
        'Real-world throughput tests confirm sub-2ms local latency even on crowded apartment channels.',
    },
    {
      source: { id: 'financial-times', name: 'Financial Times' },
      author: 'Henrik Solberg',
      title: 'Nordic Sovereign Funds Double Down on Geothermal District Heating Infrastructure',
      description:
        'Deep closed-loop geothermal boreholes are emerging as a reliable baseload partner to intermittent wind power.',
      url: 'https://www.ft.com/climate-capital',
      urlToImage: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=600&q=80',
      publishedAt: hoursAgoIso(96),
      content:
        'Long-duration infrastructure investors cite predictable 30-year operating margins.',
    },
    {
      source: { id: 'nature', name: 'Nature' },
      author: 'Dr. Javier Ruiz',
      title: 'Wearable Biosensors Track Hydration and Electrolyte Balance Non-Invasively',
      description:
        'Microfluidic skin patches tested in clinical endurance trials matched lab blood panels within five percent accuracy.',
      url: 'https://www.nature.com/subjects/health-sciences',
      urlToImage: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600&q=80',
      publishedAt: hoursAgoIso(120),
      content:
        'Continuous sweat analytics could soon help clinicians monitor vulnerable patients during summer heatwaves.',
    },
    {
      source: { id: 'the-guardian', name: 'The Guardian' },
      author: 'Beatrice Holm',
      title: 'Restored Coastal Wetlands Cut Storm Surge Damage in Long-Term Ecological Study',
      description:
        'A ten-year survey across thirty estuaries found mangrove and salt-marsh buffers outperformed concrete seawalls on cost and biodiversity.',
      url: 'https://www.theguardian.com/environment',
      urlToImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80',
      publishedAt: hoursAgoIso(168),
      content:
        'Coastal planners are incorporating natural tidal buffers into municipal flood resilience budgets.',
    },
  ]
}

/**
 * Paginated NewsAPI-shaped mock headlines response for keyless/offline runs.
 */
export function getMockTopHeadlines(page: number, pageSize: number): MockNewsResponseDto {
  const all = buildFixtures()
  const safePage = Math.max(1, page)
  const safeSize = Math.max(1, pageSize)
  const start = (safePage - 1) * safeSize
  const slice = all.slice(start, start + safeSize)

  return {
    status: 'ok',
    totalResults: all.length,
    articles: slice,
  }
}

/**
 * Case-insensitive keyword search across mock NewsAPI fixtures.
 */
export function getMockSearchResults(query: string): MockNewsResponseDto {
  const normalized = query.trim().toLowerCase()
  if (normalized.length === 0) {
    return { status: 'ok', totalResults: 0, articles: [] }
  }

  const all = buildFixtures()
  const matches = all.filter((article) => {
    const haystack = [
      article.title ?? '',
      article.description ?? '',
      article.source?.name ?? '',
      article.author ?? '',
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(normalized)
  })

  return {
    status: 'ok',
    totalResults: matches.length,
    articles: matches,
  }
}
