| File name | File path | short description |
|---|---|---|
| `HSBC_MultiAgent_Demo_Plan.md` | `HSBC_MultiAgent_Demo_Plan.md` | Master plan/spec for the HSBC India multi-agent capacity planning demo. |
| `Phase4_Cursor_Prompts.md` | `Phase4_Cursor_Prompts.md` | Frontend build prompts/spec for the Phase 4 UI implementation. |
| `requirements.txt` | `requirements.txt` | Python dependencies for FastAPI backend + data/ML tooling. |
| `.env.example` | `.env.example` | Example environment file (includes `ANTHROPIC_API_KEY` placeholder). |
| `.python-version` | `.python-version` | Pins Python version (3.11) for consistent dev/runtime. |
| `.nvmrc` | `.nvmrc` | Pins Node version (20 LTS) for the frontend toolchain. |
| `docker-compose.yml` | `docker-compose.yml` | Compose definition to run `backend` + `frontend` together. |
| `generator.py` | `backend/data/generator.py` | Generates India-specific synthetic metrics CSV for Jan 1–Mar 17, 2026 in 5-min intervals. |
| `train.py` | `backend/models/train.py` | Placeholder for training/serializing Random Forest + Isolation Forest models (Phase 5). |
| `main.py` | `backend/main.py` | FastAPI entrypoint (currently provides `/health` and app bootstrap). |
| `orchestrator.py` | `backend/agents/orchestrator.py` | Orchestrator agent that calls ingestion/forecast/anomaly/scenario/explanation/reporting and composes shared context. |
| `ingestion_agent.py` | `backend/agents/ingestion_agent.py` | Ingestion agent: loads latest metrics + India event context and determines dominant rail. |
| `forecasting_agent.py` | `backend/agents/forecasting_agent.py` | Forecasting agent: builds India feature flags and returns 60-min CPU prediction + time-to-threshold. |
| `anomaly_agent.py` | `backend/agents/anomaly_agent.py` | Anomaly detection agent: detects outliers (last hour) and classifies anomaly type + severity incl. RBI breach risk. |
| `scenario_agent.py` | `backend/agents/scenario_agent.py` | Scenario planner: runs what-if multipliers and returns a comparison table with traffic-light + RBI risk. |
| `explanation_agent.py` | `backend/agents/explanation_agent.py` | Feature explanation agent: turns feature importances into plain-English India SRE insights. |
| `reporting_agent.py` | `backend/agents/reporting_agent.py` | Reporting agent: produces executive summary bullets, recommended actions, and chart list (₹ Cr + IST). |
| `data_tools.py` | `backend/tools/data_tools.py` | Data tool functions to load/query synthetic CSV (current snapshot, history, summary, trend, India event context). |
| `ml_tools.py` | `backend/tools/ml_tools.py` | ML tools (currently heuristic): CPU forecast, scenario simulation, anomaly detection, and feature importance. |
| `action_tools.py` | `backend/tools/action_tools.py` | Action tools: scaling recommendations, revenue-at-risk estimate, RBI compliance assessment, incident summary template. |
| `viz_tools.py` | `backend/tools/viz_tools.py` | Placeholder functions to prepare Plotly-ready datasets for charts (to be implemented). |
| `Dockerfile` | `frontend/Dockerfile` | Builds the frontend with Node and serves it via Nginx. |
| `nginx.conf` | `frontend/nginx.conf` | Nginx config for SPA routing and `/api` proxy to backend (SSE-safe). |
| `package.json` | `frontend/package.json` | Frontend dependencies and scripts (Vite + React + Tailwind + Plotly). |
| `vite.config.js` | `frontend/vite.config.js` | Vite config (React plugin, dev server port 3000, `/api` proxy to backend). |
| `tailwind.config.js` | `frontend/tailwind.config.js` | Tailwind theme config (navy/amber palette, rail colors, mono font). |
| `postcss.config.js` | `frontend/postcss.config.js` | PostCSS plugins for Tailwind + Autoprefixer. |
| `index.html` | `frontend/index.html` | HTML entry with dark background + JetBrains Mono and `#root`. |
| `main.jsx` | `frontend/src/main.jsx` | React bootstrap: mounts `<App />` and imports global CSS. |
| `index.css` | `frontend/src/index.css` | Global Tailwind directives + animations (shimmer, pulses, KPI flash) and UI utility classes. |
| `App.jsx` | `frontend/src/App.jsx` | Root layout wiring: header/banner, KPI panel, agent stream, charts, scenario panel, offline banner, title effect. |
| `AppHeader.jsx` | `frontend/src/components/AppHeader.jsx` | Top header with branding, RBI badge, IST clock, and streaming underline. |
| `EventBanner.jsx` | `frontend/src/components/EventBanner.jsx` | Scenario India-event banner (shows closures like RTGS/NEFT closed, shimmer for high-drama). |
| `KPITiles.jsx` | `frontend/src/components/KPITiles.jsx` | Left-panel KPI cards (UPI TPS, infra, revenue, UPI success/RBI, active rails) with loading and flash-on-change. |
| `AgentChat.jsx` | `frontend/src/components/AgentChat.jsx` | Center panel streaming agent reasoning messages with highlights, IST timestamps, typing indicator, and retry. |
| `Charts.jsx` | `frontend/src/components/Charts.jsx` | Right-panel Plotly charts (CPU forecast, rail breakdown, feature importance, anomaly timeline) with mock fallback. |
| `ScenarioPanel.jsx` | `frontend/src/components/ScenarioPanel.jsx` | Bottom scenario button grid with active detail bar, disabled state during streaming, and footer. |
| `BackendStatus.jsx` | `frontend/src/components/BackendStatus.jsx` | Fixed bottom-left badge that polls backend reachability (online vs offline demo mode). |
| `scenarios.js` | `frontend/src/constants/scenarios.js` | Scenario definitions, RBI thresholds, rail colors, and event timeline annotations. |
| `formatters.js` | `frontend/src/utils/formatters.js` | Formatting helpers (₹ Cr, TPS, %, IST time/date) and RBI status color config. |
| `mockData.js` | `frontend/src/utils/mockData.js` | Generates chart/KPI mock data for offline mode (scenario-aware). |
| `useISTClock.js` | `frontend/src/hooks/useISTClock.js` | Hook that provides a ticking IST time/date string updated every second. |
| `useAgentStream.js` | `frontend/src/hooks/useAgentStream.js` | Hook for SSE streaming + offline simulated message replay scripts. |
| `useMetrics.js` | `frontend/src/hooks/useMetrics.js` | Hook for KPI polling + chart fetch; falls back to mock data when offline or backend fails. |
| `api.js` | `frontend/src/services/api.js` | Backend API helpers (KPIs/charts/meta/health/SSE URL) and module-level offline mode detection. |
| `SMOKE_TEST.md` | `frontend/SMOKE_TEST.md` | Manual frontend verification checklist for IST/RBI/scenarios/charts/offline mode. |
| `.gitkeep` | `data/.gitkeep` | Keeps the `data/` directory tracked for synthetic CSV output placement. |

