# Cursor Prompt: HSBC India Capacity Planning — Synthetic Data Generator

---

## CONTEXT (Read before generating any code)

You are building a **synthetic data generator** for an Algoleap demo of a multi-agent AI capacity planning system for HSBC India's payment platform. The generated data will be consumed by:

1. A Claude-powered multi-agent system (Orchestrator + 5 specialist agents)
2. A scikit-learn Random Forest model trained to predict CPU 60 minutes ahead
3. An Isolation Forest anomaly detector
4. A React + Plotly frontend dashboard shown to HSBC India SRE leadership

**The data must reflect India's payment infrastructure reality:**
- UPI is the dominant rail (16+ billion transactions/month nationally as of Jan 2026)
- NEFT runs in half-hourly batches, 8am–7pm IST weekdays
- RTGS has a hard 4:30pm IST daily cutoff creating a predictable surge
- NACH executes salary mandates in bulk on the last working day of each month
- India has a rich calendar of public holidays affecting load patterns differently by region
- All timestamps must be in IST (UTC+5:30); all revenue in INR (₹ Crores)

**Reproducibility is mandatory:** Every run with `--seed 42` must produce identical output.

---

## TASK

Create a Python module at `backend/data/generator.py` that generates synthetic infrastructure, application, and business metrics for HSBC India's payment platform. The module must:

1. Generate a time series from **2026-01-01 00:00:00 IST to 2026-03-17 23:55:00 IST** at 5-minute intervals (~22,176 rows per series)
2. Export to multiple CSV files consumed by different agents
3. Support **8 named India-specific demo scenarios** that can be triggered independently
4. Produce a **SQLite database** so agents can query data with SQL
5. Provide a **CLI entrypoint** (`python generator.py --seed 42 --output ./data/synthetic/`)
6. All `timestamp` columns must be timezone-aware `datetime64` objects in IST (`Asia/Kolkata`)

---

## INDIA EVENT CALENDAR (Jan 1 – Mar 17, 2026)

The generator must model load modifiers for every event in this table. This calendar is the backbone of all data realism.

```python
INDIA_EVENTS = {
    "2026-01-01": {"name": "New Year's Day", "type": "national_holiday",
                   "load_modifier": {"00:00-02:00": +0.40, "09:00-18:00": -0.30},
                   "rails_closed": [], "notes": "Midnight UPI gifting spike; daytime holiday dip"},

    "2026-01-13": {"name": "Lohri", "type": "regional_festival",
                   "load_modifier": {"18:00-23:00": +0.35},
                   "rails_closed": [], "notes": "Evening UPI P2P gifting spike; Punjab/Haryana dominant"},

    "2026-01-14": {"name": "Makar Sankranti / Pongal / Uttarayan",
                   "type": "regional_holiday_multi_state",
                   "load_modifier": {"08:00-20:00": +0.50, "rtgs_neft": -0.20},
                   "rails_closed": ["RTGS", "NEFT"],
                   "notes": "Bank holiday in TN, Gujarat, AP — RTGS/NEFT closed in those states; UPI gifting high nationally"},

    "2026-01-23": {"name": "Netaji Subhas Chandra Bose Jayanti", "type": "regional_holiday",
                   "load_modifier": {"all_day": -0.15},
                   "rails_closed": [],
                   "notes": "Holiday in West Bengal and Odisha — regional dip only"},

    "2026-01-26": {"name": "Republic Day", "type": "national_holiday",
                   "load_modifier": {"00:00-23:59": -0.40, "ecommerce_upi": +0.60},
                   "rails_closed": ["RTGS", "NEFT"],
                   "notes": "RTGS/NEFT closed; Amazon/Flipkart Republic Day Sale drives massive UPI/IMPS surge from midnight"},

    "2026-01-31": {"name": "Month-End Salary Credits (January)", "type": "nach_batch_day",
                   "load_modifier": {"07:00-10:00": +0.80},
                   "rails_closed": [],
                   "notes": "NACH batch + bulk NEFT + UPI salary credits triple surge 7am-10am IST"},

    "2026-02-01": {"name": "Union Budget Day", "type": "market_event",
                   "load_modifier": {"all_day": +0.25, "14:00-17:00": +0.40},
                   "rails_closed": [],
                   "notes": "Budget announcement triggers RTGS/NEFT/UPI spikes as markets and corporates react"},

    "2026-02-02": {"name": "Post-Budget Settlement", "type": "market_event",
                   "load_modifier": {"all_day": +0.15},
                   "rails_closed": [],
                   "notes": "Elevated baseline from mutual fund, insurance, and equity settlement flows"},

    "2026-02-14": {"name": "Valentine's Day", "type": "commercial_event",
                   "load_modifier": {"18:00-23:00": +0.30},
                   "rails_closed": [],
                   "notes": "Evening UPI gifting + Myntra/Nykaa/Amazon e-commerce order surge"},

    "2026-02-19": {"name": "Maha Shivaratri", "type": "regional_holiday",
                   "load_modifier": {"all_day": -0.20},
                   "rails_closed": [],
                   "notes": "State holiday in Karnataka, AP, MP, Rajasthan — partial enterprise dip"},

    "2026-02-26": {"name": "Month-End Salary Credits (February)", "type": "nach_batch_day",
                   "load_modifier": {"07:00-10:00": +0.80},
                   "rails_closed": [],
                   "notes": "Same NACH batch pattern as Jan 31"},

    "2026-03-14": {"name": "Holi", "type": "national_holiday",
                   "load_modifier": {"all_day": -0.30, "upi_p2p": +0.70},
                   "rails_closed": ["RTGS", "NEFT"],
                   "notes": "RTGS/NEFT closed; UPI P2P gifting very high; Holi sale e-commerce surge"},
}

# Daily recurring patterns (apply every applicable day)
DAILY_RECURRING = {
    "rtgs_cutoff_window": {
        "time": "15:45-16:30 IST weekdays",
        "load_modifier": +0.40,
        "rail": "RTGS",
        "notes": "Corporate treasuries rush RTGS submissions before 4:30pm hard cutoff daily"
    },
    "neft_batch_settlement": {
        "time": "Every 30 mins 08:00-19:00 IST weekdays",
        "pattern": "sawtooth",
        "notes": "Queue depth rises between settlements, resets at each batch"
    },
    "morning_ramp": {
        "time": "09:00-10:30 IST weekdays",
        "load_modifier": +0.30,
        "notes": "Corporate and retail payment systems coming online"
    }
}
```

---

## REQUIRED DATA DOMAINS

### Domain 1: Infrastructure Metrics (`infra_metrics.csv`)

Generate per-server metrics for **15 payment API servers** across two Indian DCs:
- Mumbai DC (primary): `payment-api-in-mum-01` through `payment-api-in-mum-10` (handles 70% of traffic)
- Bengaluru DC (DR/overflow): `payment-api-in-blr-01` through `payment-api-in-blr-05` (handles 30%; takes overflow during Mumbai anomalies)

Each server row:

```
timestamp_ist, server_id, cluster, datacenter, region,
cpu_usage_pct, memory_usage_gb, memory_usage_pct,
jvm_heap_pct, jvm_gc_pause_ms,
disk_io_read_mbps, disk_io_write_mbps,
network_in_gbps, network_out_gbps,
thread_pool_active, thread_pool_queue_depth,
pod_restarts_last_hour
```

**Realism rules for infrastructure:**
- `cpu_usage_pct`: Base 58–68% during peak hours (10am–1pm and 3:30pm–5pm IST weekdays), 40–55% off-peak, 35–45% weekends/Sundays. Apply India event calendar modifiers. Clamp to [10, 95].
- `memory_usage_gb`: Follows CPU with a 2-period (10 min) lag — simulates JVM GC pressure. Range 20–90 GB. Mean 45 GB.
- `jvm_heap_pct`: Sawtooth pattern — rises to 78–82%, drops sharply on GC collection events. Period ~30 minutes. This is the UPI Java stack.
- `jvm_gc_pause_ms`: Normally 20–50ms; spikes to 200–500ms during GC collection events.
- `thread_pool_queue_depth`: Near-zero normally; spikes proportional to CPU when CPU > 80%. Critical signal during NACH batch storm.
- `pod_restarts_last_hour`: Poisson(0.05) normally; spikes to Poisson(0.8) during anomaly windows.
- **Mumbai vs Bengaluru split:** During anomaly scenarios, Mumbai CPU spikes to 90%+ while Bengaluru CPU rises from 30% → 55% as it absorbs overflow traffic.

**IST dual-peak daily seasonality:**
- Peak 1: 10am–1pm IST (morning corporate + retail payments)
- Peak 2: 3:30pm–5pm IST (pre-RTGS-cutoff corporate treasury surge)
- Off-peak trough: 2pm–3pm IST (post-lunch dip)
- Night trough: 11pm–7am IST
- Use `sin` waves for smooth ramps; do NOT use random steps between peaks

---

### Domain 2: Application Metrics (`app_metrics.csv`)

```
timestamp_ist, service_name, payment_rail,
requests_per_min, p50_latency_ms, p95_latency_ms, p99_latency_ms,
error_rate_pct, error_count, timeout_count,
transaction_volume, payment_success_rate_pct,
upi_success_rate_pct,
circuit_breaker_state, throttled_requests_count,
upi_tps, neft_batch_queue_depth, rtgs_requests_per_min,
imps_requests_per_min, nach_pending_mandates
```

**Services to simulate (India payment stack):**
- `upi-payment-gateway` — Core UPI processing; highest traffic; Java/Spring Boot
- `neft-batch-processor` — NEFT settlement engine; half-hourly batch windows
- `rtgs-real-time-engine` — RTGS gross settlement; real-time, high-value
- `imps-24x7-service` — Immediate payments; 24×7; moderate steady traffic
- `fraud-detection-ml` — ML scoring per transaction; high CPU, deployed on GPU nodes
- `nach-mandate-executor` — Bulk mandate execution; dormant most of day; intense burst on salary day
- `account-ledger-service` — Balance updates; read-heavy
- `notification-dispatcher` — SMS/WhatsApp/email alerts; lower priority, can be throttled

**Realism rules for India payment rails:**

**UPI (`upi_tps`):**
- Normal weekday: Poisson(1000) TPS base, peak 1,800 TPS during dual peaks
- Festival days (Holi, Makar Sankranti, Diwali): peak 3,000+ TPS
- Republic Day Sale midnight: 2,500 TPS from midnight to 2am IST
- UPI is the #1 CPU driver — ensure `upi_tps` correlation with `cpu_usage_pct` is 0.55–0.70
- `upi_success_rate_pct`: 99.7–99.9% normally; drops toward 99.5% RBI threshold during peak stress

**NEFT (`neft_batch_queue_depth`):**
- Sawtooth: queue rises 0 → 500 over 30 minutes, resets to 0 at each settlement (8am, 8:30am, 9am... 7pm IST weekdays)
- Zero on Sundays and national holidays (RTGS/NEFT closed)
- Salary day (Jan 31, Feb 26): queue depth peaks at 2,000+ during 7am–10am batch

**RTGS (`rtgs_requests_per_min`):**
- Weekdays: relatively flat 50–150 req/min from 9am–3:30pm IST
- 3:45pm–4:30pm IST: spikes to 350–500 req/min (pre-cutoff corporate rush)
- Hard zero at 4:30pm IST (RTGS closes — model this as an exact dropoff, not gradual)
- Zero on Sundays and national/bank holidays

**NACH (`nach_pending_mandates`):**
- Near-zero (0–10) on normal days
- Jan 31 and Feb 26 (salary days): spikes to 50,000–80,000 pending mandates from 7am IST, drains to near-zero by 10am IST
- This is the salary day "triple spike" with UPI and NEFT

**IMPS (`imps_requests_per_min`):**
- 24×7 steady: Poisson(200) req/min; +15% during evening hours; no holiday dip (always-on rail)

**P99 latency early-warning rule:**
- `p99_latency_ms` MUST spike 2–3 periods (10–15 minutes) BEFORE CPU reaches 85% threshold in ALL stress scenarios
- Normal: 150–250ms. Under stress: 600–1,800ms. During incidents: 2,000–5,000ms.
- This is the key early-warning insight in the demo: "P99 is your canary"

**Error rate rule:**
- `error_rate_pct`: 0.1–0.5% normally. When CPU > 80%: `base + (cpu - 80) * 0.9` (retry storms from UPI SDK clients). Clamp [0, 5].
- `circuit_breaker_state`: "CLOSED" normally → "HALF_OPEN" at error_rate > 1.5% → "OPEN" at error_rate > 3%

---

### Domain 3: Business Impact Metrics (`business_metrics.csv`)

```
timestamp_ist, india_event_active,
active_payment_sessions,
upi_transactions_per_second,
revenue_processed_inr_cr_per_min,
revenue_at_risk_inr_cr,
slo_budget_remaining_pct,
slo_status,
error_budget_burn_rate,
upi_success_rate_pct,
rbi_regulatory_breach_risk,
active_rails
```

**Calculation rules — all monetary values in INR Crores (₹ Cr):**

- `revenue_processed_inr_cr_per_min`: ₹50 Cr/min off-peak → ₹200 Cr/min during peak hours → ₹320 Cr/min during Republic Day Sale midnight / RTGS cutoff surge. (These are plausible for HSBC India's total payment throughput.)
- `revenue_at_risk_inr_cr`: When `cpu_usage_pct > 85`, calculate as `revenue_per_min × predicted_downtime_risk_factor`. Target values for demo talking points:
  - Baseline breach: ₹25–40 Cr
  - Republic Day Sale: ₹52 Cr
  - Month-end NACH storm: ₹68 Cr
  - Flash Sale emergency: ₹80 Cr (peak)
- `slo_budget_remaining_pct`: Start at 100% on Jan 1; burn proportionally to error_rate over 77 days. Should reach ~60–70% by Mar 17 (realistic for a platform with incident history).
- `slo_status`: "GREEN" if remaining > 50% | "YELLOW" if 20–50% | "RED" if < 20%
- `upi_success_rate_pct`: Match the application metrics value; tracked here for exec-level visibility
- `rbi_regulatory_breach_risk`: Boolean TRUE when `upi_success_rate_pct < 99.5%` (RBI mandated threshold for Tier-1 banks; breaching this triggers regulatory reporting obligations — this is the highest-stakes metric for HSBC India SRE leadership)
- `active_rails`: Comma-separated string of currently active rails (e.g., "UPI,IMPS,NEFT,RTGS" or "UPI,IMPS" on a national holiday)

---

### Domain 4: Scenario Snapshots (`scenarios/`)

Generate **8 separate CSV files**, each a 4-hour window. Loaded on-demand when a demo scenario button is clicked.

#### Scenario 1: `scenario_baseline.csv`
- Normal Wednesday afternoon, Mar 11, 2026 — 12:00pm–4:00pm IST
- CPU stable 58–65% on Mumbai DC, 28–35% on Bengaluru DC
- UPI TPS steady 900–1,050
- RTGS pre-cutoff surge visible at 3:45pm in this window
- All metrics GREEN; RBI badge GREEN; slo_status GREEN
- Forecast: CPU stays at 62% for next 60 minutes

#### Scenario 2: `scenario_anomaly.csv`
- Date: Jan 15, 2026 — 10:00am–2:00pm IST (day after Makar Sankranti)
- Normal morning load, then at T+30min: GC storm on 3 Mumbai servers (jvm_gc_pause spikes to 480ms)
- **Causal chain to encode:**
  - T+20min: `p99_latency_ms` rises from 180ms → 620ms (first signal)
  - T+25min: `error_rate_pct` rises from 0.3% → 1.8% (retry storm beginning)
  - T+27min: `thread_pool_queue_depth` spikes on affected Mumbai servers
  - T+30min: `cpu_usage_pct` peaks at 93% (Mumbai DC); Bengaluru DC absorbs overflow, rises 32% → 58%
  - T+35min: `upi_success_rate_pct` drops to 99.3% (approaching RBI threshold)
  - T+40min: Auto-GC recovery begins; CPU drops 93% → 78%
  - T+60min: Full recovery to 65%
- **Anomaly must be detectable by Isolation Forest at T+28min** (before CPU peaks)
- `rbi_regulatory_breach_risk` stays FALSE (99.3% is below the threshold event but recovery is fast)

#### Scenario 3: `scenario_forecast_ramp.csv`
- Date: Feb 3, 2026 — 8:00am–12:00pm IST (normal weekday morning ramp)
- CPU rising from 45% → 76% as business day starts
- UPI TPS: 400 (8am) → 1,400 (11am) — morning ramp
- NEFT queue: sawtooth pattern visible every 30 minutes from 8am
- Forecast model must predict CPU will reach 85% threshold in 42–55 minutes
- Feature signals: UPI TPS rising (primary driver), transaction volume rising, error_rate flat (this is clean load growth, not an error event)
- No anomalies; this is a "proactive scaling" scenario

#### Scenario 4: `scenario_republic_day_sale.csv`
- Date: Jan 26, 2026 — 12:00am–4:00am IST (Republic Day Sale midnight launch)
- **Context:** National holiday — RTGS/NEFT closed; only UPI and IMPS active
- `active_rails` = "UPI,IMPS" throughout
- UPI TPS: baseline 400 (midnight) → spikes to 2,450 at 12:05am (sale goes live)
- CPU: 45% → 84% within 4 periods (Mumbai DC); Bengaluru DC: 22% → 51%
- Revenue processed: ₹220 Cr/min at peak (1.5x normal peak-hour rate)
- `revenue_at_risk_inr_cr`: ₹52 Cr at peak CPU
- `upi_success_rate_pct`: dips to 99.4% at peak (just below RBI threshold — flag as `rbi_regulatory_breach_risk = TRUE` for demo drama)
- Forecast output: "CPU predicted at 87% if traffic grows another 10% — pre-scale recommended"
- Recovery visible: auto-scaling kicks in, CPU drops from 84% → 72% over 30 minutes

#### Scenario 5: `scenario_month_end_nach.csv`
- Date: Jan 31, 2026 — 6:30am–10:30am IST (last working day of January)
- **The NACH salary triple spike:**
  - 6:30am: All metrics at night-trough levels (CPU 30%, UPI TPS 150)
  - 7:00am: NACH batch begins — `nach_pending_mandates` jumps from 5 → 72,000
  - 7:05am: UPI TPS jumps from 150 → 1,800 (salary credit notifications + spending)
  - 7:10am: NEFT bulk salary NEFT credits begin arriving — `neft_batch_queue_depth` → 1,800
  - 7:15am: CPU jumps from 30% → 88% (Mumbai DC) — this is the critical moment
  - 7:20am: `revenue_at_risk_inr_cr` = ₹68 Cr
  - 7:30am: `upi_success_rate_pct` dips to 99.2% → `rbi_regulatory_breach_risk = TRUE`
  - 8:00am: Auto-scaling has added 12 pods; CPU stabilises at 74%
  - 9:00am: NACH batch completing; `nach_pending_mandates` draining
  - 10:00am: Full recovery; CPU 65%, all metrics GREEN
- **Insight for agent to surface:** "This pattern repeats on the last working day every month — pre-scaling should be automated as a calendar-triggered rule"

#### Scenario 6: `scenario_holi_weekend.csv`
- Date: Mar 14, 2026 (Saturday/Holi) — 8:00am–12:00pm IST
- **Context:** National holiday — RTGS/NEFT closed; UPI/IMPS only
- `active_rails` = "UPI,IMPS"
- UPI TPS: high gifting traffic — peaks at 2,200 TPS (UPI P2P transfers dominate)
- IMPS: elevated 350 req/min
- CPU: moderate elevation 68–76% (holiday; no corporate RTGS load)
- Payment type split: 80% UPI P2P (gifting, cash transfers), 20% e-commerce (Holi sale)
- `revenue_processed_inr_cr_per_min`: ₹140 Cr/min at peak (high UPI volume but smaller per-transaction value than RTGS)
- Forecast: CPU will stay below 80% — GREEN scenario, but demonstrates the agent understanding holiday context
- Key insight: "Holi traffic is UPI-dominated P2P, not RTGS. We need horizontal scaling for UPI processing pods, not RTGS handlers."

#### Scenario 7: `scenario_rtgs_cutoff.csv`
- Date: Feb 10, 2026 (Tuesday) — 3:00pm–5:00pm IST (the critical daily RTGS window)
- **The daily predictable flash surge:**
  - 3:00pm: Normal afternoon baseline — CPU 65%, RTGS 80 req/min
  - 3:45pm: RTGS cutoff rush begins — `rtgs_requests_per_min` jumps 80 → 420
  - 3:50pm: CPU spikes from 65% → 83% (Mumbai DC) — approaching threshold
  - 4:00pm: CPU peaks at 87% — above 85% threshold; `revenue_at_risk_inr_cr` = ₹43 Cr
  - 4:15pm: p99 latency: 190ms → 1,200ms
  - 4:28pm: CPU still 85%; `upi_success_rate_pct` at 99.6% (safe)
  - 4:30pm IST: **RTGS hard close** — `rtgs_requests_per_min` drops from 420 → 0 in one 5-minute interval
  - 4:35pm: CPU drops from 85% → 58% within 2 periods
  - 4:40pm: All metrics GREEN
- **Key demo insight:** "This exact pattern occurs every weekday at 4:30pm. This is not an incident — it's a predictable operational pattern your team should pre-scale for. The agent can trigger pre-scaling at 3:30pm automatically."

#### Scenario 8: `scenario_flash_sale.csv`
- Date: Feb 14, 2026 (Valentine's Day) — 7:00pm–9:00pm IST
- **Meesho/Myntra flash sale at 8pm IST:**
  - 7:00pm: Baseline evening — CPU 55%, UPI TPS 800
  - 8:00pm: Flash sale goes live — UPI TPS jumps 800 → 3,200 in one 5-minute interval
  - 8:05pm: CPU: 55% → 91% (Mumbai DC); thread pool queue depth maxes out
  - 8:07min: `circuit_breaker_state` → "HALF_OPEN"
  - 8:10min: CPU 93%; `circuit_breaker_state` → "OPEN"; `upi_success_rate_pct` → 99.1%
  - 8:10min: `rbi_regulatory_breach_risk = TRUE`; `revenue_at_risk_inr_cr` = ₹80 Cr (peak)
  - 8:15pm: Flash sale traffic stabilises (sold out); UPI TPS drops 3,200 → 900
  - 8:20pm: CPU 93% → 68% as traffic normalises
  - 8:30pm: Full recovery; circuit breaker "CLOSED"; RBI risk FALSE
- **Critical moment for the demo:** The 10-minute window where RBI breach risk is TRUE and ₹80 Cr is at risk — this is the most dramatic scenario and must be the climax of the demo

---

### Domain 5: Model Training Dataset (`training_data.csv`)

A complete Jan 1 – Mar 17 flat table for ML training (denormalized, all features + target):

```
timestamp_ist, cpu_usage_pct, memory_usage_gb, memory_usage_pct,
upi_tps, neft_batch_queue_depth, rtgs_requests_per_min,
imps_requests_per_min, nach_pending_mandates,
p99_latency_ms, error_rate_pct, transaction_volume,
jvm_heap_pct, thread_pool_queue_depth,
hour_ist, day_of_week, is_weekend,
is_ist_peak_hour_1,        # 1 if 10:00-13:00 IST, else 0
is_ist_peak_hour_2,        # 1 if 15:30-17:00 IST, else 0
is_rtgs_window,            # 1 if 15:45-16:30 IST weekday, else 0
is_nach_batch_day,         # 1 if last working day of month, else 0
is_india_public_holiday,   # 1 for Republic Day, Holi, etc.
is_festival_day,           # 1 for Lohri, Makar Sankranti, Valentine's Day, etc.
is_budget_day,             # 1 on Feb 1 only
upi_tps_rolling_30min,     # Rolling 6-period mean of upi_tps
neft_queue_trend,          # Rising/flat/falling: +1/0/-1
cpu_memory_ratio,          # cpu_usage_pct / (memory_usage_gb + 1)
throughput_per_cpu,        # upi_tps / (cpu_usage_pct + 1)
error_trend_12period,      # Rolling 12-period (60 min) mean of error_rate_pct
p99_latency_trend_6period, # Rolling 6-period (30 min) mean of p99_latency_ms
cpu_next_60min             # TARGET: cpu_usage_pct shifted -12 periods (60 min ahead)
```

**Critical feature engineering notes:**
- `is_rtgs_window` is the most important calendar feature — it explains the daily 4:30pm surge
- `is_nach_batch_day` is a binary flag that fires only on Jan 31 and Feb 26 in this dataset
- `upi_tps_rolling_30min` smooths the high-variance UPI signal into a usable trend feature
- `p99_latency_trend_6period` is the early-warning leading indicator (rises before CPU)
- `cpu_next_60min` must have zero NaN values — forward-fill the last 12 rows

---

## IMPLEMENTATION REQUIREMENTS

### Class Structure

```python
# backend/data/generator.py

import pandas as pd
import numpy as np
import pytz
import sqlite3
import logging
from pathlib import Path

IST = pytz.timezone('Asia/Kolkata')

class HSBCIndiaSyntheticDataGenerator:
    def __init__(self, seed: int = 42,
                 start_date: str = "2026-01-01",
                 end_date: str = "2026-03-17"):
        """
        Generator for HSBC India payment platform synthetic data.
        Date range: Jan 1 2026 to Mar 17 2026, all timestamps in IST.
        """
        np.random.seed(seed)
        self.seed = seed
        self.start_dt = IST.localize(pd.Timestamp(start_date))
        self.end_dt = IST.localize(pd.Timestamp(end_date + " 23:55:00"))
        self.timestamps = pd.date_range(self.start_dt, self.end_dt, freq='5min', tz=IST)
        self.n = len(self.timestamps)

    def generate_all(self, output_dir: str) -> dict[str, str]:
        """Generate all domains and return dict of {domain_name: file_path}."""
        ...

    def generate_infra_metrics(self) -> pd.DataFrame:
        """15 servers (10 Mumbai + 5 Bengaluru), 5-min intervals, Jan 1–Mar 17."""
        ...

    def generate_app_metrics(self) -> pd.DataFrame:
        """8 India payment services with rail-specific metrics."""
        ...

    def generate_business_metrics(self) -> pd.DataFrame:
        """₹ Crore revenue metrics, RBI compliance flag, active rails."""
        ...

    def generate_scenario(self, scenario_name: str) -> pd.DataFrame:
        """Generate a 4-hour (48-row) scenario snapshot by name."""
        ...

    def generate_training_data(self) -> pd.DataFrame:
        """Denormalized, ML-ready table with India-specific features and target."""
        ...

    def write_sqlite(self, output_path: str) -> None:
        """Write all tables to SQLite for agent SQL queries."""
        ...

    def validate(self) -> bool:
        """Self-check all output files against quality assertions."""
        ...

    # Internal helpers
    def _apply_ist_dual_peak_seasonality(self, base: float, hour_ist: int, day_of_week: int) -> float:
        """Two-hump IST seasonality: 10am-1pm and 3:30pm-5pm peaks."""
        ...

    def _apply_india_event_modifier(self, base: float, timestamp_ist: pd.Timestamp) -> float:
        """Look up and apply load modifier from INDIA_EVENTS calendar."""
        ...

    def _generate_neft_sawtooth(self, timestamps: pd.DatetimeIndex) -> np.ndarray:
        """Sawtooth queue pattern resetting every 30 min during 8am-7pm IST weekdays."""
        ...

    def _generate_rtgs_cutoff_spike(self, timestamps: pd.DatetimeIndex) -> np.ndarray:
        """Daily spike 3:45-4:30pm IST weekdays; hard zero at 4:30pm."""
        ...

    def _generate_nach_batch_storm(self, timestamps: pd.DatetimeIndex) -> np.ndarray:
        """Massive burst on last working day of each month, 7am-10am IST."""
        ...

    def _apply_upi_cpu_correlation(self, upi_tps: np.ndarray) -> np.ndarray:
        """Ensure UPI TPS → CPU correlation is 0.55-0.70 (UPI is #1 driver)."""
        ...

    def _inject_p99_early_warning(self, df: pd.DataFrame, cpu_col: str) -> pd.DataFrame:
        """Ensure p99 latency rises 2-3 periods before CPU threshold breach."""
        ...

    def _inject_scenario_anomaly(self, df: pd.DataFrame, scenario_name: str) -> pd.DataFrame:
        """Inject scenario-specific stress patterns into a 4-hour window."""
        ...

    def _mumbai_bengaluru_overflow(self, mum_cpu: np.ndarray) -> np.ndarray:
        """Bengaluru CPU rises as Mumbai spikes (overflow routing model)."""
        ...


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="HSBC India Synthetic Data Generator")
    parser.add_argument("--seed", type=int, default=42, help="Random seed (default: 42)")
    parser.add_argument("--output", type=str, default="./data/synthetic/")
    parser.add_argument("--scenario", type=str, default="all",
                        choices=["all","baseline","anomaly","forecast_ramp",
                                 "republic_day_sale","month_end_nach","holi_weekend",
                                 "rtgs_cutoff","flash_sale"])
    args = parser.parse_args()

    gen = HSBCIndiaSyntheticDataGenerator(seed=args.seed)
    paths = gen.generate_all(args.output)
    gen.validate()
    print(f"✅ Generated {len(paths)} datasets → {args.output}")
```

### Output Files

After `python generator.py --seed 42 --output ./data/synthetic/`:

```
data/synthetic/
├── infra_metrics.csv          # ~315,000 rows (15 servers × 22,176 time points)
├── app_metrics.csv            # ~177,408 rows (8 services × 22,176 time points)
├── business_metrics.csv       # 22,176 rows
├── training_data.csv          # 22,176 rows (denormalized, ML-ready)
├── hsbc_india_capacity_demo.db   # SQLite: all tables + indexes on timestamp_ist
├── scenarios/
│   ├── scenario_baseline.csv              # 48 rows
│   ├── scenario_anomaly.csv               # 48 rows
│   ├── scenario_forecast_ramp.csv         # 48 rows
│   ├── scenario_republic_day_sale.csv     # 48 rows
│   ├── scenario_month_end_nach.csv        # 48 rows
│   ├── scenario_holi_weekend.csv          # 48 rows
│   ├── scenario_rtgs_cutoff.csv           # 48 rows
│   └── scenario_flash_sale.csv            # 48 rows
└── generator_manifest.json    # seed, row counts, date range Jan 1–Mar 17 2026, schema, IST confirmation
```

### Validation Requirements (`validate()` method assertions)

- [ ] All timestamps are timezone-aware and in IST (`Asia/Kolkata`)
- [ ] All CPU values in [10, 95]
- [ ] All error rates in [0, 5]
- [ ] `upi_tps` correlation with `cpu_usage_pct` is between 0.55 and 0.70
- [ ] `p99_latency_ms` spike precedes CPU spike by 2+ periods in anomaly scenario
- [ ] `rtgs_requests_per_min` is exactly 0 after 4:30pm IST on all weekdays
- [ ] `neft_batch_queue_depth` is exactly 0 on Sundays and national holidays
- [ ] `nach_pending_mandates` > 10,000 on Jan 31 and Feb 26 between 7am–10am IST
- [ ] `rbi_regulatory_breach_risk` is TRUE at least once in flash_sale and month_end_nach scenarios
- [ ] Each scenario CSV has exactly 48 rows (4 hours × 12 five-min intervals)
- [ ] `cpu_next_60min` has zero NaN values in training_data.csv
- [ ] Weekday CPU mean > Sunday CPU mean by at least 15 percentage points
- [ ] Mumbai DC CPU > Bengaluru DC CPU by approximately 20–25 percentage points on normal days
- [ ] SQLite DB contains all 8 tables (infra, app, business, training, + 4 scenario tables sampled)
- [ ] `revenue_at_risk_inr_cr` in flash_sale scenario peaks between ₹75 Cr and ₹85 Cr
- [ ] `revenue_at_risk_inr_cr` in month_end_nach scenario peaks between ₹60 Cr and ₹75 Cr

---

## CODING STANDARDS

- Use `numpy` random functions only after `np.random.seed(seed)` is called — never `random.random()`
- All `timestamp` columns must be `datetime64` with `tz=Asia/Kolkata` — never naive UTC
- Use `pd.date_range(..., tz='Asia/Kolkata')` for time index generation
- Add docstrings to every public method
- Add inline comments wherever a "magic number" appears (e.g., `# 12 = 60min / 5min interval`, `# 288 = intervals per day at 5-min frequency`)
- Log generation progress with Python `logging` at INFO level
- All monetary values formatted as `₹ X.X Cr` in string columns; raw float in numeric columns
- Never hardcode "GBP", "£", or "UK" anywhere — this is an India deployment

---

## DEPENDENCIES

```
pandas>=2.0
numpy>=1.24
pytz>=2023.3      # for IST timezone handling
scipy>=1.10       # for seasonal decomposition helpers
sqlite3           # stdlib
```

Do NOT add scikit-learn — the ML model is trained separately in `models/train.py`.

---

## DEMO NARRATIVE ALIGNMENT

The generated data must produce these exact talking points in the 30-minute demo with Sanjay:

| # | Talking Point | Data Constraint to Enforce |
|---|---|---|
| 1 | "UPI TPS is your #1 CPU driver" | `upi_tps` ↔ `cpu_usage_pct` correlation: 0.55–0.70 |
| 2 | "We give you 60 minutes of advance warning" | Forecast scenario: clear rising trend 60+ min before threshold |
| 3 | "Republic Day Sale: RTGS and NEFT are closed — this is a UPI-only surge" | `active_rails = "UPI,IMPS"` on Jan 26; RTGS/NEFT both zero |
| 4 | "Month-end NACH is a predictable storm — we can automate pre-scaling" | Jan 31 CPU must exceed 85% within 15 min of NACH batch start |
| 5 | "RTGS cutoff at 4:30pm IST is your biggest daily predictable event" | RTGS spike every weekday 3:45–4:30pm; hard zero at 4:30pm |
| 6 | "Flash sale: ₹80 Cr revenue at risk, RBI breach triggered" | Exact peak `revenue_at_risk_inr_cr` ≈ 80 in flash_sale scenario |
| 7 | "P99 latency is your canary — it fires 10–15 minutes before CPU peaks" | p99 rises 2–3 periods before CPU in ALL stress scenarios |
| 8 | "Holi is a holiday for RTGS but a peak day for UPI gifting" | Mar 14: zero RTGS; UPI TPS at 2,200+ |

---

*Prompt version: 2.0 | Project: HSBC India Capacity Planning Demo | Team: Algoleap SRE | Date range: Jan 1 – Mar 17, 2026 IST*
