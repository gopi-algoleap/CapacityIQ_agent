# HSBC India — Capacity Planning Multi-Agent Claude Demo: High-Level Plan

> **Audience:** Algoleap Engineering Team (internal build guide)  
> **Purpose:** Demo-ready multi-agent system for HSBC India SRE Leadership (Sanjay Purohit)  
> **Format:** Synthetic data, Claude Agents, web UI — no real HSBC data required  
> **Target Demo Duration:** 30 minutes (aligned to Sanjay's confirmed availability)  
> **Geography:** India — all timestamps in IST (UTC+5:30), all currency in INR (₹)  
> **Payment Rails in Scope:** UPI, NEFT, RTGS, IMPS, FASTag, NACH (salary/mandate)

---

## Context & Goal

We are building a **working multi-agent demo** that shows HSBC India SRE leadership how AI agents powered by Claude can autonomously handle capacity planning decisions for their India payment platform — from data ingestion and anomaly detection through to scaling recommendations and what-if scenario planning.

The demo is grounded in **India-specific realities**: UPI's explosive transaction volumes, month-end NACH salary credit surges, RBI settlement window cutoffs for RTGS/NEFT, and peak commercial events like Republic Day sales, IPL season, and Holi festival weekend. These are patterns Sanjay's team deals with daily — the demo must reflect them credibly.

This goes **beyond the single-model POC** in the existing guide and demonstrates the agentic, collaborative, and explainable AI story that differentiates Algoleap.

---

## Phase 0: Architecture Decisions (Day 1 — Morning)

Before writing any code, align the team on the following design choices.

### 0.1 Agent Topology

Choose a **hierarchical multi-agent pattern**:

```
                    ┌─────────────────────┐
                    │  Orchestrator Agent  │
                    │  (Claude Sonnet 4)   │
                    └────────┬────────────┘
           ┌─────────────────┼──────────────────────┐
           ▼                 ▼                      ▼
  ┌──────────────┐  ┌──────────────────┐  ┌──────────────────┐
  │  Ingestion   │  │  Forecasting     │  │  Incident &      │
  │  Agent       │  │  Agent           │  │  Scenario Agent  │
  └──────────────┘  └──────────────────┘  └──────────────────┘
           ▼                 ▼                      ▼
  ┌──────────────┐  ┌──────────────────┐  ┌──────────────────┐
  │  Anomaly     │  │  Feature         │  │  Reporting &     │
  │  Detection   │  │  Explanation     │  │  Visualization   │
  │  Agent       │  │  Agent           │  │  Agent           │
  └──────────────┘  └──────────────────┘  └──────────────────┘
```

**Alternative approaches considered:**
- *Flat peer-to-peer agents:* Simpler but harder to demonstrate clear reasoning chains to an exec audience.
- *Single agent with many tools:* Less visually compelling for a demo — doesn't showcase "swarm" intelligence.
- **Chosen: Hierarchical** — the Orchestrator narrates its reasoning in a live chat panel, making it immediately legible to non-technical HSBC India stakeholders.

### 0.2 Tech Stack Decision

| Layer | Choice | Rationale |
|---|---|---|
| Agent Framework | Claude API (direct, with tool_use) | Avoids framework lock-in; easy to demo in browser |
| Frontend | React + Tailwind (single-page) | Fast to build, polished look |
| Backend | FastAPI (Python) | Same language as ML model code |
| Data Store | SQLite + Pandas in-memory | No infra needed for demo |
| ML Model | scikit-learn Random Forest | Already validated in POC guide |
| Visualization | Plotly.js (client-side) | Interactive charts in browser |
| Deployment | Docker Compose (single command) | Avoids laptop/environment issues at HSBC India site |
| Timezone | `pytz.timezone('Asia/Kolkata')` throughout | All timestamps in IST; critical for RBI window simulation |

### 0.3 Eight Demo Scenarios — India-Specific

Each scenario is a "button" in the UI that triggers the full agent pipeline. Scenarios are ordered by increasing drama for the 30-minute demo.

| # | Scenario Name | India Event | Traffic Multiplier |
|---|---|---|---|
| 1 | **Baseline Health Check** | Normal Wednesday 2pm IST | 1.0x |
| 2 | **Anomaly Detected** | GC storm during UPI batch processing | 1.0x + spike |
| 3 | **60-Minute Forecast** | Pre-market morning ramp 9am–11am IST | Gradual 1.0→1.6x |
| 4 | **Republic Day Sale** | Amazon/Flipkart Republic Day Sale (Jan 26) | +60% sustained |
| 5 | **Month-End Salary Credits** | NACH mandate execution, last working day | +80% step surge |
| 6 | **Holi Festival Weekend** | Festival + e-commerce gifting spike (Mar 14) | +70% weekend |
| 7 | **RBI RTGS Cutoff Window** | RTGS closes 4:30pm IST — last-minute surge | +120% for 15 min |
| 8 | **Flash Sale Emergency** | Meesho / Myntra 10-min flash sale | +200% spike |

> **Why 8 scenarios instead of 6?** India has more high-stakes, time-bounded events than a typical Western payment platform. The RBI RTGS cutoff window and month-end NACH credits are unique to India and will immediately resonate with Sanjay's team.

---

## Phase 1: Repository & Project Setup (Day 1 — Afternoon)

### 1.1 Create Project Structure

```
capacityiq-agents/
├── README.md
├── docker-compose.yml
├── backend/
│   ├── main.py                  # FastAPI entry point
│   ├── agents/
│   │   ├── orchestrator.py      # Master agent
│   │   ├── ingestion_agent.py
│   │   ├── forecasting_agent.py
│   │   ├── anomaly_agent.py
│   │   ├── scenario_agent.py
│   │   ├── explanation_agent.py
│   │   └── reporting_agent.py
│   ├── tools/
│   │   ├── data_tools.py        # Tool functions exposed to Claude
│   │   ├── ml_tools.py
│   │   └── viz_tools.py
│   ├── data/
│   │   └── generator.py         # Synthetic data generator (Phase 2)
│   └── models/
│       └── train.py             # ML training pipeline
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── AgentChat.jsx    # Live agent reasoning stream
│   │   │   ├── Dashboard.jsx    # KPI tiles (₹ currency, IST clock)
│   │   │   ├── Charts.jsx       # Plotly charts
│   │   │   └── ScenarioPanel.jsx
│   └── package.json
└── data/
    └── synthetic/               # Generated CSV files live here
```

### 1.2 Environment Setup

- Create `.env` with `ANTHROPIC_API_KEY`
- Pin Python version to 3.11
- Pin Node version to 20 LTS
- Set `np.random.seed(42)` globally for reproducible demo data
- Set default timezone: `os.environ['TZ'] = 'Asia/Kolkata'` at app startup

---

## Phase 2: Synthetic Data Generation (Day 2)

> **This is the most critical phase.** Poor data = unimpressive demo. The data must tell an India payment story.

### 2.1 Date Range

- **Start:** 2026-01-01 00:00:00 IST (New Year's Day — itself a traffic event)
- **End:** 2026-03-17 23:55:00 IST (current date)
- **Total:** ~77 days × 288 intervals/day = ~22,176 rows per time series
- **Interval:** 5 minutes

### 2.2 Data Requirements by Scenario

| Scenario | Pattern | Key Signal |
|---|---|---|
| Baseline | Stable 58–68% CPU | Flat, normal noise on a weekday afternoon |
| Anomaly | Single spike 65% → 93% at T+30min | UPI batch processor GC storm |
| 60min Forecast | Gradual ramp 52% → 79% (9am IST ramp) | Latency leading, not errors |
| Republic Day Sale | Sustained +60% requests from midnight Jan 26 | CPU plateau 80–87% |
| Month-End NACH | Step function +80% at 8am IST last working day | NACH + UPI + NEFT triple spike |
| Holi Weekend | +70% weekend transactions Mar 14 | UPI P2P gifting dominant driver |
| RBI RTGS Cutoff | +120% for exactly 15 minutes before 4:30pm IST | RTGS burst, sharp drop at 4:30 |
| Flash Sale | +200% for 10 minutes → back to baseline | Circuit breaker triggered |

### 2.3 India-Specific Event Calendar (Jan 1 – Mar 17, 2026)

The data generator must embed **reduced or elevated load** for every event below:

| Date | Event | Load Effect |
|---|---|---|
| Jan 1 | New Year's Day | +40% midnight–2am IST (celebration UPI payments); -30% daytime (national holiday) |
| Jan 13 | Lohri | +35% UPI P2P gifting in Punjab/Haryana; minor regional variation |
| Jan 14 | Makar Sankranti / Pongal / Uttarayan | +50% UPI gifting nationally; -20% RTGS/NEFT (state holidays in TN, Gujarat, AP) |
| Jan 23 | Netaji Subhas Chandra Bose Jayanti | -15% load in West Bengal / Odisha nodes |
| Jan 26 | Republic Day (national holiday) | Enterprise -40% (RTGS/NEFT closed); **Republic Day Sale** e-commerce +60% UPI/IMPS from midnight |
| Jan 31 | Month-end last working day (Jan) | +80% NACH salary credits + bulk NEFT 7am–10am IST; RTGS corporate payments surge |
| Feb 1 | Union Budget Day | +25% banking platform traffic; RTGS/NEFT spikes as markets react to announcements |
| Feb 2 | Post-Budget settlement day | +15% elevated baseline; mutual fund / insurance payments |
| Feb 14 | Valentine's Day | +30% e-commerce; gifting UPI P2P spike; Myntra/Nykaa order surge |
| Feb 19 | Maha Shivaratri | -20% enterprise (partial holiday in Karnataka, AP, MP, Rajasthan) |
| Feb 26 | Month-end last working day (Feb) | +80% NACH salary credits (same pattern as Jan 31) |
| Mar 14 | Holi | -30% enterprise (national holiday); +70% UPI P2P gifting + Holi sale e-commerce |
| Mar 17 | Demo Day (Tuesday) | Baseline — normal IST afternoon, no events |

### 2.4 Data Domains to Generate

**Infrastructure Metrics (5-minute intervals, Jan 1 – Mar 17, IST):**
- `cpu_usage_pct` — Payment API servers clustered as:
  - Mumbai DC (primary): `payment-api-in-mum-01` through `payment-api-in-mum-10`
  - Bengaluru DC (DR / overflow): `payment-api-in-blr-01` through `payment-api-in-blr-05`
- `memory_usage_gb` — Per server
- `jvm_heap_pct` — Java-based services (UPI stack is predominantly Java/Spring)
- `disk_io_mbps` — Storage layer
- `network_throughput_gbps`

**Application Metrics (India payment rails):**
- `upi_tps` — UPI transactions per second (dominant metric; normal 800–1,200 TPS, peaks 3,000+ TPS during events)
- `neft_batch_queue_depth` — NEFT runs in half-hourly batches during 8am–7pm IST; queue sawtooth visible
- `rtgs_requests_per_min` — Real-time gross settlement; surges before 4:30pm IST cutoff daily
- `imps_requests_per_min` — Immediate Payment Service; 24×7, relatively flat baseline
- `nach_pending_mandates` — Bulk mandate execution queue (massive spike on salary day)
- `p99_latency_ms` — Payment transaction end-to-end latency
- `error_rate_pct` — Correlated with CPU at high load
- `payment_success_rate_pct`
- `upi_success_rate_pct` — Tracked separately for RBI compliance reporting
- `circuit_breaker_state` — CLOSED / HALF_OPEN / OPEN

**Business Metrics (INR, for executive appeal):**
- `revenue_processed_inr_cr_per_min` — Between ₹50 Cr – ₹200 Cr per minute during peak hours (HSBC India scale)
- `revenue_at_risk_inr_cr` — When CPU > 85%, calculated revenue exposure. Target: ₹25–80 Cr per incident — the key exec talking point in every scenario
- `slo_budget_remaining_pct` — Error budget consumption Jan 1 to current date
- `slo_status` — GREEN / YELLOW / RED
- `rbi_regulatory_breach_risk` — Boolean: TRUE when `upi_success_rate_pct < 99.5%` (RBI mandates 99.5% UPI availability for Tier-1 banks)

### 2.5 India-Specific Data Realism Rules

- **IST dual-peak pattern:** Weekday CPU peaks 10am–1pm IST and 3:30pm–5pm IST (two humps — pre-lunch payments + pre-RTGS cutoff corporate rush)
- **UPI dominance:** `upi_tps` must be the #1 correlated metric with CPU — India's UPI volumes dwarf all other rails combined
- **NEFT batch sawtooth:** Queue depth rises between settlements and drops every 30 minutes; active 8am–7pm IST weekdays, 8am–12:30pm IST Saturdays; zero on Sundays
- **RTGS daily cutoff:** Every weekday 3:45pm–4:30pm IST, RTGS requests spike +40% as corporate treasuries rush submissions. Hard drop to zero at 4:30pm IST.
- **Saturday half-day:** RTGS and NEFT operate 8am–12:30pm IST only; model lower enterprise traffic Saturday afternoons
- **Sunday pattern:** Only IMPS and UPI active (24×7 rails); total load -45% vs weekday
- **Month-end NACH burst:** Last working day of January (Jan 31) and February (Feb 26): NACH batch executes 7am–10am IST — massive parallel debits/credits. +80% over normal morning, returns to baseline by 11am
- **RBI regulatory pressure:** Any scenario where `upi_success_rate < 99.5%` must be flagged as a **regulatory breach risk** — uniquely high-stakes for India SRE teams answerable to RBI
- **Regional DC routing:** Mumbai DC handles 70% of traffic; Bengaluru DC handles 30%. During a Mumbai anomaly, Bengaluru servers take overflow — show this clearly in the anomaly scenario data

---

## Phase 3: Agent Implementation (Days 3–4)

### 3.1 Tool Functions (The Foundation)

Each tool is a Python function decorated for Claude's `tool_use` feature. Define tools before agents.

**Data Tools:**
- `get_current_metrics()` — Returns latest 5-minute snapshot in IST
- `get_historical_metrics(hours=24)` — Returns time-series dataframe
- `get_metric_summary(metric_name)` — Stats: mean, p95, p99, max
- `detect_trend(metric_name, window_minutes=60)` — Rising/falling/flat
- `get_india_event_context(timestamp_ist)` — Returns active India event (Holi, Budget Day, RTGS cutoff window, NACH batch day, etc.) affecting the current timestamp

**ML Tools:**
- `predict_cpu_60min(current_features)` — Returns predicted CPU + confidence interval
- `run_scenario(traffic_multiplier, duration_minutes, rail_type)` — What-if prediction; `rail_type` accepts "UPI", "RTGS", "NACH", "ALL"
- `detect_anomalies(lookback_hours=1)` — Returns anomaly flags + severity
- `get_feature_importance()` — Top drivers of current prediction

**Action Tools:**
- `recommend_scaling_action(predicted_cpu)` — Returns scaling recommendation (pod count for Mumbai + Bengaluru DCs)
- `calculate_revenue_at_risk(predicted_cpu, duration_minutes)` — Returns ₹ Crore estimate
- `assess_rbi_compliance_risk(upi_success_rate)` — Returns compliance status vs RBI 99.5% mandate
- `generate_incident_summary()` — Structured incident brief with India regulatory context

### 3.2 Orchestrator Agent
Build Orchestrator Agent
**Responsibility:** Receives the user's scenario selection, decomposes into sub-tasks, dispatches to specialist agents, synthesises results into a coherent narrative.

**System Prompt Key Elements:**
- Role: "HSBC India SRE AI Orchestrator responsible for India payment platform reliability — UPI, NEFT, RTGS, IMPS, NACH"
- Always reason step-by-step before dispatching to sub-agents
- Frame every finding in India business terms: SLO impact, revenue at risk in ₹ Crores, and RBI regulatory compliance risk
- Proactively flag RBI compliance risk when UPI success rate approaches 99.5% threshold
- Always call at least 3 specialist agents before forming a conclusion

**Agent Loop Pattern:**
```
User selects scenario → Orchestrator analyses →
Dispatches to Ingestion Agent → Gets data + India event context →
Dispatches to Forecasting Agent → Gets 60-min CPU prediction →
Dispatches to Anomaly Agent → Gets anomaly flags →
Dispatches to Scenario Agent (if threshold breached) →
Dispatches to Explanation Agent → Gets plain-English reasoning →
Returns synthesised briefing (₹ Crores, IST timestamps, RBI status)
```

### 3.3 Specialist Agents

**Ingestion Agent**
create a Ingestion Agent
- Pulls latest metrics from the synthetic data store
- Calls `get_india_event_context()` to enrich data with calendar context (e.g., "RTGS cutoff window active — 14 minutes remaining")
- Returns a structured context summary noting which payment rail is dominant right now
- *Demo value:* Shows that the system knows it's Budget Day or Holi, not just watching raw numbers in isolation

**Forecasting Agent**
create a Forecasting Agent
- Loads the trained Random Forest model
- Calls `predict_cpu_60min()` with India-specific features: `is_rtgs_window`, `is_nach_batch_day`, `is_festival_day`, `is_india_public_holiday`
- Returns: predicted value, confidence interval, "time to threshold" if trending up
- *Alternative considered:* LSTM/Prophet for time-series — not chosen because Random Forest is more explainable for an exec audience in a 30-minute demo

**Anomaly Detection Agent**
create a Anomaly Detection Agent
- Runs Isolation Forest on last 60 minutes
- Classifies anomalies by type: CPU spike, UPI TPS burst, NEFT queue overflow, NACH batch storm, memory leak
- Returns severity: INFO / WARNING / CRITICAL / **RBI_BREACH_RISK** (India-only severity level)
- *Key demo moment:* "This anomaly is correlated with the RTGS pre-cutoff surge — this is a predictable daily pattern. Your team should pre-scale by 3:30pm IST every weekday."

**Scenario Planning Agent**
create a Scenario Planning Agent
- Accepts India-specific parameters (traffic multiplier, duration, rail_type: UPI / RTGS / NACH / ALL)
- Returns scenario comparison table with traffic light status and ₹ Crore revenue at risk per scenario
- Evaluates RBI compliance risk — uniquely impactful for HSBC India leadership

**Feature Explanation Agent**
create a Feature Explanation Agent
- Calls `get_feature_importance()`
- Translates ML feature weights into plain English India SRE insights
- Example output: "UPI TPS is the #1 CPU driver (31% weight). The pre-RTGS-cutoff surge at 4:15pm IST is a predictable daily pattern — pre-scaling by 3:30pm every weekday could prevent 85% of your threshold breach incidents."

**Reporting Agent**
create a Reporting Agent
- Composes the final structured briefing
- All monetary figures in ₹ Crores; all timestamps in IST
- Outputs: Executive Summary (3 bullets), Recommended Actions (prioritised), Charts to render
- Formats for both the live demo UI and an exportable summary

### 3.4 Agent-to-Agent Communication Pattern
create a Agent-to-Agent Communication Pattern
Use a shared **context object** passed through the orchestrator (not direct agent-to-agent calls):

```python
context = {
    "scenario": "republic_day_sale",
    "timestamp_ist": "2026-01-26T14:00:00+05:30",
    "india_event": "Republic Day national holiday + e-commerce Republic Day Sale",
    "active_rails": ["UPI", "IMPS"],           # RTGS/NEFT closed on national holiday
    "ingestion_result": {...},
    "forecast_result": {...},
    "anomaly_result": {...},
    "scenario_result": {...},
    "explanation_result": {...},
    "rbi_compliance_status": "YELLOW"          # India-specific field
}
```

---

## Phase 4: Frontend Demo UI (Day 4–5)

### 4.1 UI Layout

```
┌──────────────────────────────────────────────────────────────────┐
│  HSBC India Payment Platform — AI Capacity Command Centre         │
│  Powered by Algoleap × Claude                    IST: 14:22:07   │
├──────────────────┬─────────────────────┬─────────────────────────┤
│                  │                     │                         │
│  Live KPI Tiles  │  Agent Reasoning    │  Charts                 │
│  UPI TPS         │  (streaming chat)   │  (Plotly, 4 charts)     │
│  CPU / Memory    │                     │                         │
│  ₹ Revenue/min   │                     │                         │
│  RBI Status 🟢   │                     │                         │
├──────────────────┴─────────────────────┴─────────────────────────┤
│  [Baseline] [Anomaly] [Forecast] [Republic Day Sale]             │
│  [Month-End NACH] [Holi Weekend] [RTGS Cutoff] [Flash Sale]      │
└──────────────────────────────────────────────────────────────────┘
```

**India-specific UI requirements:**
- IST clock live in header
- All revenue in ₹ Crores (e.g., "₹47.3 Cr at risk")
- RBI Compliance badge permanently visible: 🟢 GREEN / 🟡 YELLOW / 🔴 RED (Breach Risk)
- Active India event banner when scenario is running (e.g., "🎆 Republic Day Sale — Jan 26 2026 | RTGS/NEFT CLOSED | UPI/IMPS only")

### 4.2 Agent Reasoning Stream

```
🤖 Orchestrator: Analysing Republic Day Sale scenario for HSBC India...
🗓️  India Event Context: Republic Day (national holiday) — RTGS/NEFT closed today
📊 Dispatching to Ingestion Agent → fetching current metrics (IST: 14:00)
✅ Ingestion Agent: Active rails: UPI, IMPS only. CPU 71%, UPI TPS 2,240
🔮 Dispatching to Forecasting Agent → running 60-min prediction
✅ Forecasting Agent: Predicted CPU at T+60min = 87.4% ⚠️ ABOVE THRESHOLD
⚠️  RBI Check: UPI success rate 99.2% — approaching 99.5% mandate threshold
⚡ Dispatching to Scenario Agent → evaluating +60% e-commerce traffic
✅ Scenario Agent: Revenue at risk ₹52 Cr. Scale to 35 pods (Mum) + 18 pods (Blr)
💡 Dispatching to Explanation Agent → analysing drivers
✅ Explanation Agent: UPI TPS is #1 driver (31%). P2P gifting + e-commerce payments.
📋 Orchestrator: RECOMMENDATION: Pre-scale by 13:30 IST. Alert SRE on-call (Bengaluru DR ready).
```

### 4.3 Four Key Charts (Always Visible)

1. **Actual vs Predicted CPU** (last 4 hours IST + 60-min forecast with confidence band)
2. **India Payment Rail Breakdown** (UPI / NEFT / RTGS / IMPS / NACH stacked bar — hourly, IST)
3. **Feature Importance Horizontal Bar** (top 8 drivers — `upi_tps` should dominate)
4. **Anomaly Timeline with India Events Overlay** (Jan 1 – Mar 17, red anomaly markers + event annotations for Budget Day, Holi, Republic Day Sale, month-end NACH dates)

---

## Phase 5: ML Model Training Pipeline (Parallel with Phase 3)

### 5.1 Training Sequence

1. Generate full Jan 1 – Mar 17, 2026 synthetic dataset (Phase 2)
2. Engineer India-specific features: `is_rtgs_window`, `is_nach_batch_day`, `is_festival_day`, `is_india_public_holiday`, `upi_tps_rolling_30min`, `neft_queue_trend`
3. Train Random Forest (n_estimators=100, random_state=42)
4. Evaluate: target MAE < 12%
5. Train Isolation Forest for anomaly detection (contamination=0.01)
6. Serialize both models with joblib
7. Load at FastAPI startup (no retraining during demo)

### 5.2 India Feature Importance Expectation

| Expected Rank | Feature | Reason |
|---|---|---|
| 1 | `upi_tps` | Dominant transaction rail in India; highest correlation with CPU |
| 2 | `error_trend_12period` | Retry storms at high load |
| 3 | `is_rtgs_window` | Daily predictable surge 3:45–4:30pm IST |
| 4 | `nach_pending_mandates` | Salary-day batch storm |
| 5 | `p99_latency_trend_6period` | Leading indicator — rises before CPU |
| 6 | `memory_usage_gb` | GC pressure under JVM load |

If `upi_tps` is NOT the top feature after training, revisit the data generation correlation parameters — the demo narrative depends on this ranking.

---

## Phase 6: Integration & Demo Rehearsal (Day 5–6)

### 6.1 Integration Testing

- Scenario button click → first agent response: **< 2 seconds**
- Full agent pipeline completion: **< 15 seconds**
- Chart render: **< 1 second after data returned**

### 6.2 Demo Script Alignment (30-minute session with Sanjay)

| Time | Activity | Scenario |
|---|---|---|
| 0–2 min | "This is your India payment platform — UPI, NEFT, RTGS, NACH, IST clock live" | Setup |
| 2–5 min | Normal operations, RBI badge GREEN, rail breakdown chart | Baseline |
| 5–10 min | GC storm detected before it peaks; Bengaluru DC takes overflow | Anomaly |
| 10–14 min | 60-min advance warning of morning load ramp | Forecast |
| 14–18 min | Republic Day: RTGS/NEFT closed, UPI-only surge, ₹ at risk | Republic Day Sale |
| 18–22 min | Salary credits: NACH + NEFT + UPI triple spike | Month-End NACH |
| 22–25 min | RTGS cutoff window — predictable daily flash surge, 4:30pm hard stop | RTGS Cutoff |
| 25–28 min | Flash sale emergency — circuit breaker, RBI breach risk triggered | Flash Sale |
| 28–30 min | Q&A — agents can answer ad-hoc India questions live | — |

> **10-minute cut version:** Scenarios 1 (Baseline) + 3 (Forecast) + 7 (RTGS Cutoff — most India-unique, will resonate most with Sanjay).

### 6.3 Failure Mode Preparation

- Prepare fallback PNG screenshots for all 8 scenarios with ₹ figures pre-filled
- Test on restricted network (HSBC India offices may have egress filtering)
- Verify all times display IST — no UTC leakage

---

## Phase 7: Packaging & Delivery (Day 6)

### 7.1 Docker Compose Setup

Single command launch: `docker-compose up --build`

Services:
- `backend` — FastAPI on port 8000
- `frontend` — React on port 3000 (or Nginx-served build)
- Startup: pre-generate Jan 1 – Mar 17, 2026 synthetic data and train models
- All logs in IST

### 7.2 Demo Laptop Checklist

- [ ] Docker Desktop running and tested
- [ ] `ANTHROPIC_API_KEY` in `.env` (never commit this)
- [ ] System timezone confirmed as IST or app-level override working
- [ ] All containers pre-pulled and cached offline
- [ ] Fallback PNGs in `/demo-fallback/` with ₹ Crore figures
- [ ] Full run-through completed at least twice on the exact demo machine
- [ ] Sanjay's 30-minute slot confirmed (Mon/Wed/Fri per email)

---

## Risk Register

| Risk | Likelihood | Mitigation |
|---|---|---|
| Claude API latency > 5s per agent | Medium | Reduce to 3 agents; pre-cache RTGS scenario results |
| HSBC India office has restricted internet | Medium | Full offline mode with pre-computed agent outputs |
| Demo feels too synthetic | Medium | Use exact India dates (Jan 26 Republic Day, Mar 14 Holi, Union Budget Feb 1); use ₹ Crore figures at HSBC India scale |
| 30 minutes runs long | High | 10-minute cut: Baseline + Forecast + RTGS Cutoff |
| Sanjay asks about COBOL mainframe payment batch | Medium | "Ingestion Agent is rail-agnostic — we add mainframe metrics in Phase 2" |
| Sanjay asks about RBI DPDPA compliance reporting | Low | "RBI Compliance Risk flag is the foundation — automated report generation is Phase 2" |
| UPI TPS numbers feel unrealistic | Medium | Validate against NPCI published data: NPCI reported 16+ billion UPI transactions/month in Jan 2026 ≈ ~370 TPS average, ~3,000 TPS peak — use these anchors in the generator |

---

## Success Criteria for Demo Sign-off

- Agents produce a coherent narrative for all 8 India scenarios
- Revenue-at-risk in ₹ Crores feels realistic for HSBC India scale
- RBI compliance risk surfaced proactively — not as an afterthought
- IST timestamps throughout — zero UTC leakage in the UI
- HSBC India SRE team recognises India event patterns immediately
- Sanjay Purohit requests a follow-up with real Prometheus / Dynatrace data
- Demo completes within 30 minutes with time for Q&A

---

*Document owner: Algoleap SRE Engineering Team | Last updated: March 2026 | Context: HSBC India Payment Platform*
