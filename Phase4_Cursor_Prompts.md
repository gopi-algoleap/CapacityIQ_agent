# HSBC India — Phase 4 Frontend Demo UI
## Step-by-Step Cursor Prompts

> **How to use:** Paste each numbered prompt block into Cursor's AI chat (Cmd+L / Ctrl+L) one at a time,
> in order. Wait for each step to complete and verify the file before moving to the next.
> Steps are ordered by dependency — never skip ahead.

---

## 🧭 MASTER CONTEXT (Paste this FIRST into Cursor — pin it or keep it in composer context)

```
We are building a React + Tailwind frontend for the HSBC India AI Capacity Command Centre demo.
The app connects to a FastAPI backend running on http://localhost:8000.
Tech stack: React 18, Vite, Tailwind CSS v3, Plotly.js.
All timestamps must be in IST (UTC+5:30). All currency in ₹ Crores (e.g. ₹47.3 Cr).
The UI has 3 panels: KPI Tiles (left), Agent Reasoning Stream (centre), Plotly Charts (right).
8 scenario buttons at the bottom trigger the full multi-agent pipeline via SSE streaming.
RBI Compliance badge (🟢/🟡/🔴) is always visible in the header.
Design aesthetic: dark command-centre / trading-floor — deep navy background, amber/gold accents,
monospace data, sharp green for live metrics. Professional, not playful.
```

---

## STEP 1 — Scaffold the Frontend Project

**Paste into Cursor:**

```
In the `frontend/` directory, set up a Vite + React + Tailwind project from scratch.

1. Create `frontend/package.json` with these exact dependencies:
   - react: ^18.3.0
   - react-dom: ^18.3.0
   - plotly.js-dist-min: ^2.30.0
   - react-plotly.js: ^2.6.0
   - tailwindcss: ^3.4.0
   - autoprefixer: ^10.4.0
   - postcss: ^8.4.0
   - vite: ^5.2.0
   - @vitejs/plugin-react: ^4.2.0

2. Create `frontend/vite.config.js`:
   - React plugin enabled
   - Dev server proxy: all `/api` requests proxied to `http://localhost:8000`
   - Dev server port: 3000

3. Create `frontend/tailwind.config.js`:
   - Content paths: `./src/**/*.{js,jsx}`
   - Extend theme with custom colors:
     - `navy`: { DEFAULT: '#0a0e1a', 800: '#0d1424', 700: '#111827', 600: '#1a2235' }
     - `amber`: { DEFAULT: '#f59e0b', dim: '#92400e' }
     - `emerald-live`: '#10b981'
     - `rail-upi`: '#3b82f6'    (blue)
     - `rail-neft`: '#8b5cf6'   (purple)
     - `rail-rtgs`: '#f59e0b'   (amber)
     - `rail-imps`: '#10b981'   (green)
     - `rail-nach`: '#ef4444'   (red)
   - Extend fontFamily: `mono: ['JetBrains Mono', 'Fira Code', 'monospace']`

4. Create `frontend/postcss.config.js` with tailwindcss and autoprefixer plugins.

5. Create `frontend/index.html`:
   - Dark background (#0a0e1a) as body background to prevent flash
   - Google Fonts link for JetBrains Mono (weights 400, 500, 700)
   - Root div with id="root"
   - Script src="/src/main.jsx" type="module"

6. Create `frontend/src/main.jsx`:
   - Import React, ReactDOM, App, './index.css'
   - ReactDOM.createRoot(document.getElementById('root')).render(<App />)

7. Create `frontend/src/index.css`:
   - @tailwind base; @tailwind components; @tailwind utilities;
   - Custom scrollbar for dark theme: ::-webkit-scrollbar { width: 4px }
     ::-webkit-scrollbar-track { background: #0a0e1a }
     ::-webkit-scrollbar-thumb { background: #f59e0b; border-radius: 2px }
   - .agent-message animation: fadeSlideIn 0.3s ease-out
   - @keyframes fadeSlideIn { from { opacity:0; transform: translateY(8px) } to { opacity:1; transform:translateY(0) } }
   - .kpi-pulse animation: pulse 2s infinite for the live green dot
   - .chart-container height: 100%; min-height: 220px;
```

---

## STEP 2 — Constants: Scenarios, India Events, RBI Rules

**Paste into Cursor:**

```
Create `frontend/src/constants/scenarios.js` with the following exported constants:

1. `SCENARIOS` array of 8 objects, each with:
   { id, label, emoji, description, trafficMultiplier, railsAffected, indiaEvent, isHighDrama }

   Scenarios (in order):
   1. id:'baseline',           label:'Baseline',          emoji:'📊', trafficMultiplier:1.0,
      railsAffected:['UPI','NEFT','RTGS','IMPS','NACH'],
      description:'Normal Wednesday 2pm IST — all rails healthy',
      indiaEvent:null, isHighDrama:false

   2. id:'anomaly',            label:'Anomaly',           emoji:'⚠️',  trafficMultiplier:1.0,
      railsAffected:['UPI','IMPS'],
      description:'GC storm during UPI batch processing — CPU spike 65→93%',
      indiaEvent:'UPI Batch GC Storm', isHighDrama:true

   3. id:'forecast',           label:'Forecast',          emoji:'🔮', trafficMultiplier:1.6,
      railsAffected:['UPI','NEFT','RTGS'],
      description:'60-minute advance warning: 9am–11am IST morning ramp',
      indiaEvent:'Pre-market ramp', isHighDrama:false

   4. id:'republic_day',       label:'Republic Day Sale', emoji:'🎆', trafficMultiplier:1.6,
      railsAffected:['UPI','IMPS'],
      description:'Jan 26 — RTGS/NEFT CLOSED. Amazon/Flipkart sale. +60% UPI/IMPS',
      indiaEvent:'Republic Day (national holiday) — RTGS/NEFT CLOSED | UPI/IMPS only',
      isHighDrama:true,
      bannerDate:'Jan 26 2026'

   5. id:'month_end_nach',     label:'Month-End NACH',    emoji:'💰', trafficMultiplier:1.8,
      railsAffected:['NACH','UPI','NEFT'],
      description:'Last working day — NACH salary credits + NEFT bulk. +80% step surge 7am–10am',
      indiaEvent:'Month-End NACH Salary Credits — 31 Jan 2026',
      isHighDrama:true

   6. id:'holi_weekend',       label:'Holi Weekend',      emoji:'🎨', trafficMultiplier:1.7,
      railsAffected:['UPI','IMPS'],
      description:'Mar 14 Holi — enterprise -30%, UPI P2P gifting +70%',
      indiaEvent:'Holi Festival (national holiday) — UPI P2P gifting surge',
      isHighDrama:false

   7. id:'rtgs_cutoff',        label:'RTGS Cutoff',       emoji:'⏰', trafficMultiplier:2.2,
      railsAffected:['RTGS','UPI'],
      description:'4:30pm IST — RTGS closes. 15-min surge +120%. Hard stop at 4:30pm.',
      indiaEvent:'RBI RTGS Settlement Cutoff — 16:30 IST',
      isHighDrama:true

   8. id:'flash_sale',         label:'Flash Sale',        emoji:'⚡', trafficMultiplier:3.0,
      railsAffected:['UPI','IMPS'],
      description:'Meesho/Myntra 10-min flash sale — +200%. Circuit breaker risk.',
      indiaEvent:'Flash Sale Emergency — Circuit Breaker Risk',
      isHighDrama:true

2. `RBI_THRESHOLDS` object:
   { upiSuccessRateMin: 99.5, cpuWarning: 75, cpuCritical: 85, latencyWarnMs: 500 }

3. `RAIL_COLORS` object:
   { UPI:'#3b82f6', NEFT:'#8b5cf6', RTGS:'#f59e0b', IMPS:'#10b981', NACH:'#ef4444' }

4. `INDIA_EVENTS_TIMELINE` array of objects for chart annotations:
   { date:'2026-01-26', label:'Republic Day Sale', color:'#f59e0b' }
   { date:'2026-01-31', label:'Month-End NACH', color:'#ef4444' }
   { date:'2026-02-01', label:'Union Budget', color:'#8b5cf6' }
   { date:'2026-02-14', label:"Valentine's Day", color:'#ec4899' }
   { date:'2026-02-26', label:'Month-End NACH', color:'#ef4444' }
   { date:'2026-03-14', label:'Holi', color:'#f97316' }
```

---

## STEP 3 — Utility Functions: INR Formatter, IST Helpers, RBI Status

**Paste into Cursor:**

```
Create `frontend/src/utils/formatters.js` with these exported functions:

1. `formatINRCrore(value, decimals=1)` → string
   - Converts raw number to "₹{n} Cr" format
   - If value >= 100: "₹{n} Cr" with decimals
   - If value < 1: "₹{(value*100).toFixed(0)} L" (lakhs)
   - Always prefix with ₹ symbol
   - Example: formatINRCrore(47.3) → "₹47.3 Cr"
   - Example: formatINRCrore(0.85) → "₹85 L"

2. `formatTPS(value)` → string
   - If value >= 1000: "{(value/1000).toFixed(1)}K TPS"
   - Else: "{value} TPS"
   - Example: formatTPS(2240) → "2.2K TPS"

3. `formatPct(value, decimals=1)` → string
   - "{value.toFixed(decimals)}%"

4. `getRBIStatusConfig(upiSuccessRate, cpu)` → { status, label, emoji, color, bgColor }
   - GREEN:  upiSuccessRate >= 99.5 AND cpu < 75
     → { status:'GREEN', label:'RBI Compliant', emoji:'🟢', color:'#10b981', bgColor:'rgba(16,185,129,0.15)' }
   - YELLOW: upiSuccessRate >= 99.2 OR (cpu >= 75 AND cpu < 85)
     → { status:'YELLOW', label:'Monitor Closely', emoji:'🟡', color:'#f59e0b', bgColor:'rgba(245,158,11,0.15)' }
   - RED:    upiSuccessRate < 99.2 OR cpu >= 85
     → { status:'RED', label:'Breach Risk', emoji:'🔴', color:'#ef4444', bgColor:'rgba(239,68,68,0.15)' }

5. `formatISTTime(date)` → string "HH:MM:SS" in IST
   - Use Intl.DateTimeFormat with timeZone:'Asia/Kolkata', hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false
   - Returns just the time string

6. `formatISTDateTime(date)` → string "DD MMM YYYY, HH:MM IST"
   - Full date-time in IST

7. `getScenarioRailsLabel(railsAffected)` → string
   - Joins rails: "UPI · IMPS" or "UPI · NEFT · RTGS"

8. `clampCPUColor(cpuPct)` → hex color string
   - < 65:  '#10b981' (green)
   - 65–75: '#f59e0b' (amber)
   - 75–85: '#f97316' (orange)
   - > 85:  '#ef4444' (red)
```

---

## STEP 4 — Custom Hook: useISTClock

**Paste into Cursor:**

```
Create `frontend/src/hooks/useISTClock.js`:

Export a custom hook `useISTClock()` that:

1. Initialises state: { timeString: '', dateString: '', istDate: null }

2. Uses useEffect with setInterval at 1000ms to:
   - Get current Date()
   - Format time as IST using Intl.DateTimeFormat:
     timeZone: 'Asia/Kolkata'
     hour: '2-digit', minute: '2-digit', second: '2-digit'
     hour12: false
   - Format date as IST: { weekday:'short', day:'2-digit', month:'short', year:'numeric', timeZone:'Asia/Kolkata' }
   - Update state with both formatted strings and raw Date

3. Returns { timeString, dateString, istDate }

4. Clears interval on unmount.

The hook must never import from formatters.js — it should do the formatting inline to avoid
circular dependencies.
```

---

## STEP 5 — Custom Hook: useAgentStream

**Paste into Cursor:**

```
Create `frontend/src/hooks/useAgentStream.js`:

Export a custom hook `useAgentStream()` that manages SSE streaming from the backend agent pipeline.

State managed:
- `messages`: array of { id, type, text, timestamp, agentName, isComplete }
  - type: 'orchestrator' | 'ingestion' | 'forecasting' | 'anomaly' | 'scenario' | 'explanation' | 'reporting' | 'system' | 'error'
- `isStreaming`: boolean
- `isComplete`: boolean
- `error`: string | null
- `currentScenario`: string | null

The EMOJI_MAP for agent types (used to prefix messages in the UI):
  orchestrator: '🤖'
  ingestion:    '📊'
  forecasting:  '🔮'
  anomaly:      '⚠️'
  scenario:     '⚡'
  explanation:  '💡'
  reporting:    '📋'
  system:       '🗓️'
  error:        '❌'

Exposed functions:

1. `startScenario(scenarioId)`:
   - Sets isStreaming=true, isComplete=false, error=null, currentScenario=scenarioId
   - Clears messages array (add a 'system' message: "Initialising agent pipeline for scenario: {scenarioId}...")
   - Opens EventSource to: `/api/run-scenario?scenario=${scenarioId}`
   - On each SSE message:
     - Parse JSON: { type, agent, text, metadata }
     - If type === 'agent_message': append to messages with unique id (Date.now() + Math.random())
     - If type === 'complete': set isComplete=true, isStreaming=false, close EventSource
     - If type === 'error': set error=text, isStreaming=false, close EventSource
   - On EventSource error: set error='Connection to agent pipeline lost. Check backend.', isStreaming=false

2. `clearMessages()`:
   - Reset all state to initial values

3. `getAgentEmoji(agentType)`:
   - Returns emoji from EMOJI_MAP; default '🔄'

Return: { messages, isStreaming, isComplete, error, currentScenario, startScenario, clearMessages, getAgentEmoji }

IMPORTANT: Close any existing EventSource before opening a new one (prevent leaks).
Store EventSource ref with useRef.
```

---

## STEP 6 — Custom Hook: useMetrics

**Paste into Cursor:**

```
Create `frontend/src/hooks/useMetrics.js`:

Export a custom hook `useMetrics(scenarioId, refreshIntervalMs=5000)` that:

1. Manages state:
   - `kpis`: { upiTPS, cpuPct, memoryPct, revPerMinCr, upiSuccessRate, rbiStatus, activeRails, podCountMum, podCountBlr }
   - `chartData`: { cpuTimeline, railBreakdown, featureImportance, anomalyTimeline }
   - `isLoading`: boolean
   - `error`: string | null

2. Fetches KPI data from `/api/metrics/kpis?scenario=${scenarioId}` on mount and every refreshIntervalMs.
   - If scenarioId is null, fetch baseline metrics.

3. Fetches chart data from `/api/metrics/charts?scenario=${scenarioId}` on scenarioId change.
   - This fetch is separate and only triggered when scenarioId changes (not on polling interval).

4. Default KPI fallback values (used when backend is unavailable — offline demo mode):
   - upiTPS: 1840, cpuPct: 62, memoryPct: 58, revPerMinCr: 73.4
   - upiSuccessRate: 99.7, rbiStatus: 'GREEN'
   - activeRails: ['UPI','NEFT','RTGS','IMPS','NACH']
   - podCountMum: 22, podCountBlr: 8

5. On fetch error: log to console, keep previous state, set error message.
   Do NOT crash — the demo must survive backend restarts.

6. Cleanup: clear interval on unmount.

Return: { kpis, chartData, isLoading, error }
```

---

## STEP 7 — Component: AppHeader

**Paste into Cursor:**

```
Create `frontend/src/components/AppHeader.jsx`:

Props: { rbiStatus, timeString, dateString }

Render a full-width header bar with these sections:

LEFT SECTION:
- Company badge: small "HSBC" text in HSBC red (#db0011) + bold "India" in white
- Separator pipe |
- App title in white: "Payment Platform — AI Capacity Command Centre"
- Below title (smaller, muted): "Powered by Algoleap × Claude"

CENTER SECTION (RBI Compliance badge — ALWAYS VISIBLE):
- Pill-shaped badge with background from getRBIStatusConfig()
- Content: {emoji} RBI {label}
- Pulse animation when status is RED (use CSS animate-pulse on a dot)
- Must be clearly readable at a glance — make it prominent (min-width: 200px)

RIGHT SECTION (IST Clock):
- Label "IST" in amber/muted
- Large monospace time: timeString (e.g. "14:22:07")
  - Use font-family: 'JetBrains Mono', monospace; font-size: 1.4rem; color: #f59e0b
- Small date below: dateString (e.g. "Tue, 17 Mar 2026")

STYLING:
- Background: #0d1424 (navy-800)
- Bottom border: 1px solid rgba(245,158,11,0.2) (amber, subtle)
- Full width, px-6, py-3
- Display: flex, justify-between, align-center
- Height: ~64px

Import getRBIStatusConfig from '../utils/formatters'.
```

---

## STEP 8 — Component: EventBanner

**Paste into Cursor:**

```
Create `frontend/src/components/EventBanner.jsx`:

Props: { scenario } — the active scenario object from SCENARIOS constant (or null).

Behaviour:
- If scenario is null OR scenario.indiaEvent is null: render nothing (return null).
- Otherwise: render a prominent full-width banner below the header.

Banner content:
- Left: scenario.emoji + " " + scenario.indiaEvent (bold, large)
- Right: scenario.bannerDate (if present) + " | " + getScenarioRailsLabel(scenario.railsAffected)
- If scenario.railsAffected does NOT include 'RTGS' or 'NEFT': append "| ⚠️ RTGS/NEFT CLOSED"
  (Only add this when those rails are explicitly excluded — Republic Day Sale, Anomaly, Flash Sale)

STYLING:
- Background: linear gradient from rgba(245,158,11,0.15) to rgba(245,158,11,0.05)
- Top and bottom border: 1px solid rgba(245,158,11,0.3)
- Text color: #f59e0b (amber)
- Padding: px-6 py-2
- Font: monospace, text-sm
- For isHighDrama scenarios: add a slow left-to-right shimmer animation on the background
  (use @keyframes shimmer in index.css)
- Animate-in on mount: slide down from -20px with opacity 0→1 over 0.3s

Import getScenarioRailsLabel from '../utils/formatters', SCENARIOS from '../constants/scenarios'.
```

---

## STEP 9 — Component: KPITiles (Dashboard Panel)

**Paste into Cursor:**

```
Create `frontend/src/components/KPITiles.jsx`:

Props: { kpis, isLoading }

Render a vertical stack of KPI tiles in the left panel. Each tile is a card.

TILES (in order):

1. UPI TPS Tile:
   - Header: "UPI Transactions/sec" with a pulsing green dot (live indicator)
   - Value: formatTPS(kpis.upiTPS) — large, monospace, amber color
   - Sub: "NPCI Rail" in muted text
   - Color accent bar on left: RAIL_COLORS.UPI (#3b82f6)

2. Infrastructure Tile (CPU + Memory in one card):
   - Header: "Infrastructure"
   - CPU row: progress bar (clampCPUColor) + "{cpuPct}% CPU"
   - Memory row: progress bar (blue) + "{memoryPct}% Mem"
   - Pod count: "Mumbai: {podCountMum} pods | Bengaluru: {podCountBlr} pods"
     (smaller, monospace, muted)

3. Revenue/min Tile:
   - Header: "Revenue Processed"
   - Value: formatINRCrore(kpis.revPerMinCr) + "/min" — large, emerald color
   - Sub: "Live transaction value" in muted
   - Color accent: #10b981

4. UPI Success Rate + RBI Tile:
   - Header: "UPI Success Rate"
   - Value: formatPct(kpis.upiSuccessRate, 2) — color from getRBIStatusConfig()
   - RBI mandate label: "RBI Mandate: ≥99.5%"
   - If upiSuccessRate < 99.5: show warning icon + "APPROACHING BREACH" in amber
   - If upiSuccessRate < 99.2: show "⚠️ BREACH RISK" in red with pulse

5. Active Rails Tile:
   - Header: "Active Payment Rails"
   - For each rail in ['UPI','NEFT','RTGS','IMPS','NACH']:
     - Show pill badge: colored dot + rail name
     - If rail is in kpis.activeRails: full opacity, RAIL_COLORS[rail]
     - If not: muted/greyed-out + strikethrough text (closed rail)

LOADING STATE: When isLoading=true, show skeleton shimmer placeholders instead of values.

STYLING:
- Background per tile: #111827 (navy-700)
- Border: 1px solid rgba(255,255,255,0.06)
- Border-radius: 8px
- Padding: p-4
- Gap between tiles: gap-3
- Progress bars: h-1.5, rounded-full, transition-all duration-500
- Values: font-family monospace, font-size 1.6–2rem
- Headers: text-xs, uppercase, letter-spacing: 0.1em, color: rgba(255,255,255,0.4)

Import all formatters from '../utils/formatters', RAIL_COLORS from '../constants/scenarios'.
```

---

## STEP 10 — Component: AgentChat (Reasoning Stream)

**Paste into Cursor:**

```
Create `frontend/src/components/AgentChat.jsx`:

Props: { messages, isStreaming, isComplete, error, currentScenario, getAgentEmoji }

This is the centre panel — it streams the multi-agent reasoning in real time.

HEADER BAR (inside the panel):
- Title: "🧠 Agent Reasoning Stream"
- Right side: if isStreaming → show "● LIVE" in green with pulse; if isComplete → "✓ Complete" in emerald; if idle → "Waiting..."

MESSAGE LIST (scrollable, auto-scrolls to bottom on new message):
- Each message renders as a row:
  - Emoji prefix based on message.type (from getAgentEmoji)
  - Agent name in colored label (match agent type to color — orchestrator:amber, ingestion:blue, forecasting:purple, scenario:orange, explanation:cyan, reporting:green, error:red)
  - Message text in white/light-grey
  - Timestamp (IST) in tiny muted text on the right
- Add class "agent-message" for the fadeSlideIn animation (defined in index.css Step 1)
- Messages that contain "⚠️" or "BREACH" or "CRITICAL": highlight the entire row with rgba(239,68,68,0.08) background + left border 2px solid #ef4444
- Messages with "RECOMMENDATION" or "📋": highlight with rgba(245,158,11,0.08) + amber left border
- Messages with "✅": light emerald left border

TYPING INDICATOR:
- While isStreaming: show animated "..." dots at bottom of list
  (three dots fading in and out with staggered animation-delay)

ERROR STATE:
- If error is not null: show a red error card below the message list
  with the error text and a "Retry" button (calls clearMessages externally — accept onRetry prop)

EMPTY STATE:
- If messages.length === 0: show centered placeholder:
  "Select a scenario below to activate the agent pipeline"
  with a subtle agent topology diagram hint (just text, no image needed)

AUTO-SCROLL: Use useEffect + useRef on message list — scrollTop = scrollHeight on every messages update.

STYLING:
- Full panel height, flex-col
- Message list: flex-1, overflow-y-auto, px-4, py-3, gap-2
- Background: #0a0e1a
- Agent name labels: text-xs, px-2 py-0.5, rounded, font-medium
- Message text: text-sm, leading-relaxed
- Monospace for numbers and metrics inline in messages
```

---

## STEP 11 — Component: Charts (4 Plotly Charts)

**Paste into Cursor:**

```
Create `frontend/src/components/Charts.jsx`:

Props: { chartData, activeScenario }

Render 4 Plotly charts in a 2x2 grid (or vertical stack on narrow screens).
Use `react-plotly.js` (import Plot from 'react-plotly.js').

SHARED PLOTLY LAYOUT DEFAULTS (create a const `basePlotLayout`):
- paper_bgcolor: 'transparent'
- plot_bgcolor: 'rgba(17,24,39,0.6)'
- font: { family: 'JetBrains Mono, monospace', color: '#9ca3af', size: 10 }
- margin: { t:30, r:10, b:40, l:50 }
- xaxis: { gridcolor: 'rgba(255,255,255,0.05)', linecolor: 'rgba(255,255,255,0.1)' }
- yaxis: { gridcolor: 'rgba(255,255,255,0.05)', linecolor: 'rgba(255,255,255,0.1)' }
- legend: { bgcolor: 'transparent', font: { size: 9 } }
- hovermode: 'x unified'

---

CHART 1 — Actual vs Predicted CPU (top-left):
Title: "CPU Load — Actual vs Predicted (IST)"

Traces:
- Actual CPU: scatter line, color '#10b981' (green), name:'Actual CPU %'
- Predicted CPU: scatter line, color '#f59e0b' (amber), dash:'dash', name:'Forecast'
- Confidence band upper: scatter, mode:'lines', fill:'tonexty', fillcolor:'rgba(245,158,11,0.1)', line.width:0, showlegend:false
- Confidence band lower: scatter, mode:'lines', line.width:0, showlegend:false

Use chartData.cpuTimeline for data: { timestamps, actual, predicted, upper, lower }
If no data, use MOCK data: 48 points of 5-min intervals for last 4 hours + 12 forecast points.
Mark the forecast start with a vertical line annotation (dashed amber, label "Forecast →").

Add a horizontal threshold line at y=85 (red, dashed, label "Critical Threshold").

---

CHART 2 — India Payment Rail Breakdown (top-right):
Title: "Payment Rail TPS — Hourly (IST)"

Type: bar chart, barmode:'stack'
One trace per rail: UPI, NEFT, RTGS, IMPS, NACH
Colors from RAIL_COLORS constant.

Use chartData.railBreakdown: { timestamps (hourly IST), upi, neft, rtgs, imps, nach }
If no data: generate 24 hours of realistic mock data:
  UPI: 800–3000 depending on hour (peak 10am–1pm and 3:30pm–5pm IST)
  RTGS: near-zero except 3:45–4:30pm IST where it spikes
  NEFT: sawtooth pattern every 30min during 8am–7pm, zero at night
  IMPS: flat ~200 throughout
  NACH: flat ~50 except salary day spike

If activeScenario is 'republic_day' or 'holi_weekend': set RTGS and NEFT traces to near-zero
to reflect closed rails on national holiday.

---

CHART 3 — Feature Importance (bottom-left):
Title: "ML Feature Importance — CPU Drivers"

Type: horizontal bar chart
Y-axis: feature names (reversed so top = highest importance)
X-axis: importance score 0.0–1.0

Features (use chartData.featureImportance or these mock defaults):
  upi_tps: 0.31 (MUST be #1 — demo narrative depends on this)
  error_trend_12period: 0.19
  is_rtgs_window: 0.14
  nach_pending_mandates: 0.11
  p99_latency_trend_6period: 0.09
  memory_usage_gb: 0.07
  is_festival_day: 0.05
  is_nach_batch_day: 0.04

Color bars: #3b82f6 for upi_tps (standout), #6b7280 for rest.
Add annotation on upi_tps bar: "★ Dominant Driver" in amber.

---

CHART 4 — Anomaly Timeline with India Events (bottom-right):
Title: "Anomaly Timeline — Jan 1 → Mar 17, 2026 (IST)"

Base trace: scatter line of daily avg CPU (color:'#10b981')
Anomaly markers: red dots (mode:'markers', marker.color:'#ef4444', size:8, symbol:'x')
  at dates where anomalies occurred.

India event annotations from INDIA_EVENTS_TIMELINE constant:
  For each event: vertical line + label at top
  Color from event.color, annotation.font.size:8

Use chartData.anomalyTimeline if available, else mock:
  - ~77 days of daily CPU averages (random walk around 62%, bounded 50–90%)
  - 8–12 anomaly points on event dates (Jan 26, Jan 31, Feb 1, Feb 14, Feb 26, Mar 14)

---

RESPONSIVENESS:
- Each chart: minHeight 200px, height flexible to fill grid cell
- Grid: CSS grid, 2 columns on desktop, 1 column on mobile (use Tailwind grid-cols-2 lg:grid-cols-2)
- Use Plotly config: { responsive: true, displayModeBar: false }
```

---

## STEP 12 — Component: ScenarioPanel

**Paste into Cursor:**

```
Create `frontend/src/components/ScenarioPanel.jsx`:

Props: { activeScenarioId, onSelectScenario, isStreaming }

This is the bottom panel with 8 scenario buttons.

LAYOUT:
- Full-width panel, px-6, py-4
- Top border: 1px solid rgba(245,158,11,0.15)
- Background: #0d1424
- Label above buttons (left): "DEMO SCENARIOS" in tiny amber uppercase monospace
- Buttons in two rows of 4, or one scrollable row on mobile

BUTTON DESIGN (for each scenario in SCENARIOS):
- Show: emoji + label
- State — IDLE: bg #1a2235, border rgba(255,255,255,0.1), text white
- State — ACTIVE (id === activeScenarioId): bg rgba(245,158,11,0.15), border #f59e0b, text #f59e0b, shadow glow
- State — HIGH DRAMA (isHighDrama=true): add a subtle left accent line in amber even when idle
- State — DISABLED (isStreaming && id !== activeScenarioId): opacity-40, cursor-not-allowed
- Hover (not disabled): bg rgba(255,255,255,0.05), border rgba(245,158,11,0.4), scale(1.02) transition
- Click: call onSelectScenario(scenario.id)
- Each button shows the scenario description as tooltip (title attribute)

ACTIVE SCENARIO DETAIL BAR:
- When a scenario is active, show a detail row between the label and buttons:
  "{emoji} {label} — {description} | Traffic: +{(trafficMultiplier-1)*100}% | Rails: {railsLabel}"
  - Text: amber, text-xs, monospace
  - Animate in with fadeSlideIn

KEYBOARD: Button has role="button", tabIndex=0, onKeyDown handle Enter/Space → same as onClick.
```

---

## STEP 13 — API Service Layer

**Paste into Cursor:**

```
Create `frontend/src/services/api.js`:

Export the following async functions that communicate with the FastAPI backend.
All functions should handle errors gracefully and return null on failure (never throw to UI).

BASE_URL = '/api' (proxied to localhost:8000 via Vite config)

1. `fetchKPIs(scenarioId = null)` → Promise<KPIData | null>
   - GET /api/metrics/kpis?scenario={scenarioId || 'baseline'}
   - Returns parsed JSON or null on error

2. `fetchChartData(scenarioId = null)` → Promise<ChartData | null>
   - GET /api/metrics/charts?scenario={scenarioId || 'baseline'}
   - Returns parsed JSON or null on error

3. `fetchScenarioMeta(scenarioId)` → Promise<object | null>
   - GET /api/scenarios/{scenarioId}
   - Returns scenario metadata from backend

4. `pingBackend()` → Promise<boolean>
   - GET /api/health
   - Returns true if 200, false otherwise
   - Used on app startup to detect if we're in offline mode

5. `getSSEUrl(scenarioId)` → string
   - Returns `/api/run-scenario?scenario=${scenarioId}`
   - Used by useAgentStream to open EventSource

6. Create a `MOCK_KPIS` object (used as fallback when pingBackend() returns false):
   {
     upiTPS: 1840, cpuPct: 62, memoryPct: 58,
     revPerMinCr: 73.4, upiSuccessRate: 99.7,
     rbiStatus: 'GREEN', activeRails: ['UPI','NEFT','RTGS','IMPS','NACH'],
     podCountMum: 22, podCountBlr: 8
   }

7. Export `isOfflineMode` — a module-level boolean set to true if pingBackend() fails.
   (Call pingBackend on module load and update this flag.)
```

---

## STEP 14 — Main App Assembly

**Paste into Cursor:**

```
Create (or fully rewrite) `frontend/src/App.jsx`:

This is the root layout component. It assembles all panels.

IMPORTS:
- AppHeader from './components/AppHeader'
- EventBanner from './components/EventBanner'
- KPITiles from './components/KPITiles'
- AgentChat from './components/AgentChat'
- Charts from './components/Charts'
- ScenarioPanel from './components/ScenarioPanel'
- useISTClock from './hooks/useISTClock'
- useAgentStream from './hooks/useAgentStream'
- useMetrics from './hooks/useMetrics'
- { SCENARIOS } from './constants/scenarios'
- { getRBIStatusConfig } from './utils/formatters'

STATE IN App:
- `activeScenarioId`: string | null — currently selected scenario
- `activeScenario`: full scenario object | null — derived from SCENARIOS

HANDLERS:
- `handleSelectScenario(scenarioId)`:
  1. Find scenario object from SCENARIOS
  2. Set activeScenarioId and activeScenario
  3. Call startScenario(scenarioId) from useAgentStream
  (No confirm dialog — just start immediately)

HOOKS USED:
- `const { timeString, dateString } = useISTClock()`
- `const { messages, isStreaming, isComplete, error, startScenario, clearMessages, getAgentEmoji } = useAgentStream()`
- `const { kpis, chartData, isLoading } = useMetrics(activeScenarioId)`
- `const rbiStatus = getRBIStatusConfig(kpis?.upiSuccessRate ?? 99.7, kpis?.cpuPct ?? 62)`

LAYOUT (full-screen, no scrollbar on outer):
```
<div className="flex flex-col h-screen bg-navy text-white overflow-hidden">
  <AppHeader rbiStatus={rbiStatus} timeString={timeString} dateString={dateString} />
  <EventBanner scenario={activeScenario} />

  {/* Three-panel main area */}
  <div className="flex flex-1 overflow-hidden" style={{minHeight:0}}>

    {/* LEFT: KPI Tiles — fixed width */}
    <div className="w-64 flex-shrink-0 overflow-y-auto p-3 border-r border-white/5">
      <KPITiles kpis={kpis} isLoading={isLoading} />
    </div>

    {/* CENTRE: Agent Reasoning Stream */}
    <div className="flex-1 flex flex-col overflow-hidden border-r border-white/5">
      <AgentChat
        messages={messages}
        isStreaming={isStreaming}
        isComplete={isComplete}
        error={error}
        currentScenario={activeScenarioId}
        getAgentEmoji={getAgentEmoji}
        onRetry={clearMessages}
      />
    </div>

    {/* RIGHT: Charts — fixed width */}
    <div className="w-[520px] flex-shrink-0 overflow-y-auto p-3">
      <Charts chartData={chartData} activeScenario={activeScenarioId} />
    </div>

  </div>

  {/* BOTTOM: Scenario Panel */}
  <ScenarioPanel
    activeScenarioId={activeScenarioId}
    onSelectScenario={handleSelectScenario}
    isStreaming={isStreaming}
  />
</div>
```

OFFLINE MODE BANNER:
- Add a narrow amber banner at the very top (above AppHeader) if isOfflineMode is true:
  "⚠️ Offline Mode — Backend unreachable. Showing demo mock data."
  Background: rgba(245,158,11,0.2), text amber, text-xs, centered.
  Import isOfflineMode from './services/api'.
```

---

## STEP 15 — Mock Data Generation (Offline Demo Safety Net)

**Paste into Cursor:**

```
Create `frontend/src/utils/mockData.js`:

This file generates realistic synthetic data for charts when the backend is unavailable.
It is used by useMetrics as a fallback and directly by Charts.jsx.

Export these functions:

1. `generateCPUTimeline(scenarioId = 'baseline', hoursBack = 4)`:
   Returns { timestamps, actual, predicted, upper, lower }
   - timestamps: array of IST time strings (5-min intervals, hoursBack*12 past + 12 future)
   - actual: CPU % values (baseline: 58–68, anomaly: includes spike to 89 at T-30min)
   - predicted: smooth curve fitting actual with slight lag
   - upper/lower: ±8% confidence band around predicted
   - For 'republic_day': plateau 78–86%
   - For 'flash_sale': spike to 93–97% in last 10 points

2. `generateRailBreakdown(scenarioId = 'baseline')`:
   Returns { timestamps (24 hourly IST labels), upi, neft, rtgs, imps, nach }
   - Realistic patterns per rail (see Chart 2 specs in Step 11)
   - For 'republic_day': rtgs=[0,0,...], neft=[0,0,...] (national holiday — closed)
   - For 'rtgs_cutoff': massive rtgs spike at hour 16 (4pm IST)
   - For 'month_end_nach': massive nach spike at hours 7–10

3. `generateFeatureImportance(scenarioId = 'baseline')`:
   Returns array: [{ feature, importance, isTopDriver }]
   - Default values from Step 11 Chart 3 spec
   - For 'month_end_nach': boost nach_pending_mandates to 0.22, reduce upi_tps to 0.24
   - upi_tps is ALWAYS top driver for all other scenarios (enforced)

4. `generateAnomalyTimeline()`:
   Returns { dates (daily, Jan 1 – Mar 17), avgCPU, anomalyDates, eventAnnotations }
   - 77 daily avg CPU values: random walk seeded with known anomaly spikes
   - anomalyDates: ['2026-01-26','2026-01-31','2026-02-01','2026-02-14','2026-02-26','2026-03-14']
   - eventAnnotations from INDIA_EVENTS_TIMELINE constant

5. `getMockKPIsForScenario(scenarioId)`:
   Returns KPI object matching the scenario:
   - 'baseline':       { upiTPS:1840, cpuPct:62, memoryPct:58, revPerMinCr:73.4, upiSuccessRate:99.7, activeRails:all5 }
   - 'anomaly':        { upiTPS:3120, cpuPct:89, memoryPct:74, revPerMinCr:41.2, upiSuccessRate:99.1, activeRails:['UPI','IMPS'] }
   - 'republic_day':   { upiTPS:2240, cpuPct:71, memoryPct:65, revPerMinCr:52.1, upiSuccessRate:99.2, activeRails:['UPI','IMPS'] }
   - 'rtgs_cutoff':    { upiTPS:2890, cpuPct:84, memoryPct:71, revPerMinCr:89.3, upiSuccessRate:99.3, activeRails:['UPI','RTGS'] }
   - 'flash_sale':     { upiTPS:4200, cpuPct:94, memoryPct:83, revPerMinCr:12.4, upiSuccessRate:98.8, activeRails:['UPI','IMPS'] }
   - 'month_end_nach': { upiTPS:2640, cpuPct:78, memoryPct:69, revPerMinCr:67.8, upiSuccessRate:99.4, activeRails:['NACH','UPI','NEFT'] }
   - 'holi_weekend':   { upiTPS:2190, cpuPct:68, memoryPct:61, revPerMinCr:58.9, upiSuccessRate:99.6, activeRails:['UPI','IMPS'] }
   - 'forecast':       { upiTPS:1960, cpuPct:65, memoryPct:60, revPerMinCr:76.2, upiSuccessRate:99.6, activeRails:all5 }
   - Add podCountMum and podCountBlr for each:
     - anomaly: Mum:28, Blr:14 | flash_sale: Mum:35, Blr:18 | baseline: Mum:22, Blr:8

For revenue at risk, add `revenueAtRiskCr` field:
  - anomaly:47.3, republic_day:52.1, rtgs_cutoff:31.8, flash_sale:68.4, month_end_nach:29.6
  - baseline/forecast/holi: 0 (no breach risk)
```

---

## STEP 16 — Wire Mock Data into useMetrics & Charts

**Paste into Cursor:**

```
Update `frontend/src/hooks/useMetrics.js` (edit existing file):

1. Import { getMockKPIsForScenario, generateCPUTimeline, generateRailBreakdown,
   generateFeatureImportance, generateAnomalyTimeline } from '../utils/mockData'
2. Import { isOfflineMode } from '../services/api'

3. In the fetchKPIs logic:
   - BEFORE making the fetch, if isOfflineMode === true:
     - Set kpis = getMockKPIsForScenario(scenarioId || 'baseline')
     - Set isLoading = false
     - Return early

4. In the fetchChartData logic:
   - If isOfflineMode === true:
     - Set chartData = {
         cpuTimeline: generateCPUTimeline(scenarioId),
         railBreakdown: generateRailBreakdown(scenarioId),
         featureImportance: generateFeatureImportance(scenarioId),
         anomalyTimeline: generateAnomalyTimeline()
       }
     - Return early

5. Also wrap the online fetch in a try-catch: on any failure,
   fall back to mock data silently (call the same mock functions).
   Log to console: "Backend fetch failed, using mock data for: " + scenarioId

---

Update `frontend/src/components/Charts.jsx` (edit existing file):

1. Import all four generate* functions from '../utils/mockData'
2. In each chart's data section:
   - Replace `chartData?.cpuTimeline` with:
     `chartData?.cpuTimeline ?? generateCPUTimeline(activeScenario)`
   - Do same for railBreakdown, featureImportance, anomalyTimeline
3. This guarantees charts always render — even with no backend and no chartData prop.
```

---

## STEP 17 — Mock Agent Stream (Offline SSE Simulation)

**Paste into Cursor:**

```
Update `frontend/src/hooks/useAgentStream.js` (edit existing file):

Add a `simulateStream(scenarioId)` function that replays a pre-scripted agent message sequence
when the backend is unavailable (isOfflineMode === true).

1. Import SCENARIOS from '../constants/scenarios'
2. Import { isOfflineMode } from '../services/api'

3. Add MOCK_SCRIPTS object — a map of scenarioId → array of { type, agent, text, delayMs }

Include a full script for 'republic_day' (this is the showcase scenario):
[
  { type:'agent_message', agent:'orchestrator', delayMs:300,
    text:'🤖 Orchestrator: Analysing Republic Day Sale scenario for HSBC India...' },
  { type:'agent_message', agent:'system', delayMs:800,
    text:'🗓️ India Event Context: Republic Day (national holiday) — RTGS/NEFT closed today' },
  { type:'agent_message', agent:'ingestion', delayMs:1400,
    text:'📊 Dispatching to Ingestion Agent → fetching current metrics (IST: 14:00)' },
  { type:'agent_message', agent:'ingestion', delayMs:2200,
    text:'✅ Ingestion Agent: Active rails: UPI, IMPS only. CPU 71%, UPI TPS 2,240' },
  { type:'agent_message', agent:'forecasting', delayMs:2800,
    text:'🔮 Dispatching to Forecasting Agent → running 60-min prediction' },
  { type:'agent_message', agent:'forecasting', delayMs:4000,
    text:'✅ Forecasting Agent: Predicted CPU at T+60min = 87.4% ⚠️ ABOVE THRESHOLD' },
  { type:'agent_message', agent:'system', delayMs:4500,
    text:'⚠️ RBI Check: UPI success rate 99.2% — approaching 99.5% mandate threshold' },
  { type:'agent_message', agent:'scenario', delayMs:5200,
    text:'⚡ Dispatching to Scenario Agent → evaluating +60% e-commerce traffic' },
  { type:'agent_message', agent:'scenario', delayMs:6800,
    text:'✅ Scenario Agent: Revenue at risk ₹52 Cr. Scale to 35 pods (Mum) + 18 pods (Blr)' },
  { type:'agent_message', agent:'explanation', delayMs:7400,
    text:'💡 Dispatching to Explanation Agent → analysing top CPU drivers' },
  { type:'agent_message', agent:'explanation', delayMs:8800,
    text:'✅ Explanation Agent: UPI TPS is #1 driver (31%). P2P gifting + e-commerce payments.' },
  { type:'agent_message', agent:'reporting', delayMs:9600,
    text:'📋 Orchestrator: RECOMMENDATION: Pre-scale by 13:30 IST. Alert SRE on-call (Bengaluru DR ready).' },
  { type:'complete', agent:'orchestrator', delayMs:10000, text:'' }
]

Add abbreviated scripts for all other 7 scenarios (5–7 messages each, same structure).
At minimum include: orchestrator intro, ingestion result, forecasting result, recommendation.

4. Modify `startScenario(scenarioId)`:
   - Check if isOfflineMode === true
   - If offline: call `simulateStream(scenarioId)` instead of opening EventSource

5. `simulateStream(scenarioId)`:
   - Get script from MOCK_SCRIPTS[scenarioId] (fallback to MOCK_SCRIPTS['baseline'])
   - Use setTimeout per message with cumulative delayMs
   - Append each message to messages state on schedule
   - Set isComplete=true after final message
   - Store all timeoutIds in a ref so they can be cancelled if clearMessages() is called

6. Update `clearMessages()` to also cancel all pending timeoutIds.
```

---

## STEP 18 — Final Polish & Responsive Tweaks

**Paste into Cursor:**

```
Make the following final polish passes across the frontend:

1. In `frontend/src/index.css` — ADD these missing animations:
   @keyframes shimmer {
     0%   { background-position: -200% center }
     100% { background-position: 200% center }
   }
   .shimmer-bg {
     background: linear-gradient(90deg, rgba(245,158,11,0.05) 25%, rgba(245,158,11,0.15) 50%, rgba(245,158,11,0.05) 75%);
     background-size: 200% auto;
     animation: shimmer 3s linear infinite;
   }
   .live-dot {
     width: 6px; height: 6px; border-radius: 50%; background: #10b981;
     animation: pulse-green 1.5s ease-in-out infinite;
   }
   @keyframes pulse-green {
     0%,100% { opacity:1; transform:scale(1) }
     50%      { opacity:0.4; transform:scale(0.85) }
   }
   .skeleton { background: linear-gradient(90deg, #111827 25%, #1a2235 50%, #111827 75%);
     background-size: 200% auto; animation: shimmer 1.5s linear infinite; border-radius:4px; }

2. In `AppHeader.jsx` — Add a thin animated amber underline/progress bar
   below the header that shows streaming activity:
   - When isStreaming (prop): animate a moving amber line (CSS width animation 0%→100% in 15s)
   - Pass isStreaming as prop from App.jsx

3. In `KPITiles.jsx` — Animate value changes:
   - Wrap each value in a span with a CSS class that triggers a 0.3s highlight flash (yellow fade)
   - Use a key prop or useEffect to detect value changes and add/remove the flash class

4. In `Charts.jsx` — For Chart 4 (Anomaly Timeline):
   - Add a vertical line annotation at TODAY's date (Mar 17, 2026)
   - Label it "Today" in amber
   - This visually shows the chart spans the demo period

5. In `ScenarioPanel.jsx` — Add a footer row below the scenario buttons:
   "<span muted>HSBC India × Algoleap × Claude</span>"
   "<span amber>30-min demo</span> | <span muted>Jan 1 – Mar 17, 2026 | IST</span>"
   Right-aligned, tiny text.

6. Add `frontend/src/components/BackendStatus.jsx`:
   A small fixed badge (bottom-left corner):
   - Green dot + "Backend Connected" if backend is reachable
   - Amber dot + "Demo Mode (Offline)" if isOfflineMode
   - Update every 30 seconds by re-calling pingBackend()
   - Import into App.jsx and place as a fixed-position element outside the main layout.

7. In App.jsx — add a document title effect:
   useEffect(() => {
     const base = 'HSBC India — AI Capacity Command Centre'
     document.title = activeScenario
       ? `${activeScenario.emoji} ${activeScenario.label} | ${base}`
       : base
   }, [activeScenario])
```

---

## STEP 19 — Docker & Build Verification

**Paste into Cursor:**

```
Create `frontend/Dockerfile`:

FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

---

Create `frontend/nginx.conf`:

server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    # Proxy /api to FastAPI backend
    location /api/ {
        proxy_pass http://backend:8000/;
        proxy_http_version 1.1;
        proxy_set_header Connection '';
        proxy_buffering off;           # CRITICAL for SSE streaming
        proxy_cache off;
        proxy_read_timeout 300s;
        chunked_transfer_encoding on;
    }

    # React SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }
}

---

Verify `frontend/package.json` scripts include:
  "dev":     "vite"
  "build":   "vite build"
  "preview": "vite preview"

---

In the root `docker-compose.yml` (edit existing), add the frontend service:

  frontend:
    build: ./frontend
    ports:
      - "3000:80"
    depends_on:
      - backend
    environment:
      - NODE_ENV=production

Confirm the backend service has `ANTHROPIC_API_KEY` from .env file.
```

---

## STEP 20 — Smoke Test Checklist (Run Before Demo)

**Paste into Cursor:**

```
Create `frontend/SMOKE_TEST.md` with the following checklist.
Also console.log these checks in App.jsx useEffect on mount:

SMOKE TEST CHECKLIST — Phase 4 Frontend

□ 1. IST Clock: Header shows correct IST time ticking every second
      → Open browser at 2pm. Verify HH:MM:SS increments. No UTC offset visible anywhere.

□ 2. RBI Badge visible: 🟢 GREEN shown at app load (baseline KPIs in range)

□ 3. Baseline scenario: Click [Baseline] button
      → Agent messages stream in with correct emojis and agent labels
      → KPI tiles update: CPU ~62%, UPI TPS ~1,840, Revenue ~₹73 Cr/min
      → All 4 charts render without errors
      → Event banner: NOT shown (baseline has no India event)

□ 4. Republic Day Sale scenario: Click [Republic Day Sale]
      → Event banner appears: "🎆 Republic Day Sale — Jan 26 2026 | RTGS/NEFT CLOSED | UPI/IMPS only"
      → RBI badge turns 🟡 YELLOW (upiSuccessRate 99.2%)
      → Rail Breakdown chart: RTGS and NEFT bars are near-zero
      → Agent stream shows all 12 expected messages ending with pod scaling recommendation
      → Revenue at risk appears in agent message: "₹52 Cr"

□ 5. Flash Sale scenario: Click [Flash Sale]
      → RBI badge turns 🔴 RED (upiSuccessRate 98.8%)
      → CPU tile turns red (cpuPct 94%)
      → Agent stream shows "Circuit Breaker" and "BREACH RISK" messages (highlighted red row)

□ 6. Chart 3 (Feature Importance): upi_tps bar MUST be the tallest/leftmost
      → Verify "★ Dominant Driver" annotation visible on upi_tps bar

□ 7. Scenario button state: While one scenario is streaming:
      → Other buttons are dimmed (opacity-40)
      → Active button has amber glow border

□ 8. Offline mode: Stop the backend (Ctrl+C in backend terminal)
      → App shows "⚠️ Offline Mode" banner
      → BackendStatus badge shows amber dot
      → Clicking Republic Day Sale still works (simulated stream plays)
      → Charts still render (mock data)

□ 9. Currency formatting: Verify ALL monetary figures use ₹ Crore format
      → No "INR", no "$", no raw numbers without units

□ 10. No UTC leakage: Open DevTools → Check any API response timestamps
       → All must be IST (+05:30) or IST-labelled strings. Zero UTC dates in UI.
```

---

## 🗂️ File Creation Order Summary

For reference — create files in this exact order to avoid import errors:

```
1.  frontend/package.json                         (Step 1)
2.  frontend/vite.config.js                       (Step 1)
3.  frontend/tailwind.config.js                   (Step 1)
4.  frontend/postcss.config.js                    (Step 1)
5.  frontend/index.html                           (Step 1)
6.  frontend/src/main.jsx                         (Step 1)
7.  frontend/src/index.css                        (Step 1)
8.  frontend/src/constants/scenarios.js           (Step 2)
9.  frontend/src/utils/formatters.js              (Step 3)
10. frontend/src/hooks/useISTClock.js             (Step 4)
11. frontend/src/hooks/useAgentStream.js          (Step 5 + Step 17 edit)
12. frontend/src/hooks/useMetrics.js              (Step 6 + Step 16 edit)
13. frontend/src/services/api.js                  (Step 13)
14. frontend/src/utils/mockData.js                (Step 15)
15. frontend/src/components/AppHeader.jsx         (Step 7)
16. frontend/src/components/EventBanner.jsx       (Step 8)
17. frontend/src/components/KPITiles.jsx          (Step 9)
18. frontend/src/components/AgentChat.jsx         (Step 10)
19. frontend/src/components/Charts.jsx            (Step 11 + Step 16 edit)
20. frontend/src/components/ScenarioPanel.jsx     (Step 12)
21. frontend/src/components/BackendStatus.jsx     (Step 18)
22. frontend/src/App.jsx                          (Step 14)
23. frontend/Dockerfile                           (Step 19)
24. frontend/nginx.conf                           (Step 19)
25. frontend/SMOKE_TEST.md                        (Step 20)
```

---

## ⚡ Critical Rules to Enforce at Every Step

1. **IST everywhere** — Never render a raw UTC timestamp. Always pass through Intl.DateTimeFormat with `timeZone:'Asia/Kolkata'`.
2. **₹ Crores always** — Never show raw INR numbers. Always `formatINRCrore()`.
3. **upi_tps must be #1 feature** — Chart 3 must show this. If mock data doesn't produce this, hardcode it.
4. **RBI badge always visible** — It lives in the header and must never be hidden, even during loading.
5. **Offline resilience** — Every data fetch has a mock fallback. The demo must survive a dead backend.
6. **No page scroll** — The layout is full-screen, panels scroll internally. The outer shell never scrolls.
7. **Dark theme throughout** — No white backgrounds anywhere. Background palette: #0a0e1a, #0d1424, #111827.
8. **SSE proxy must disable buffering** — nginx.conf `proxy_buffering off` is not optional. Without it, SSE will batch and the streaming effect is lost.
```
