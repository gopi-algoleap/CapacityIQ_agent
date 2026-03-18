"""
Synthetic data generator for the HSBC India capacity planning demo.

Generates 5‑minute interval metrics from 2026‑01‑01 00:00:00 IST
through 2026‑03‑17 23:55:00 IST, embedding India‑specific events
and load patterns as described in the project plan.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Dict, List

import numpy as np
import pandas as pd
import pytz


IST = pytz.timezone("Asia/Kolkata")


@dataclass(frozen=True)
class IndiaEvent:
    date: str  # YYYY-MM-DD
    name: str
    load_effect: str


INDIA_EVENTS: List[IndiaEvent] = [
    IndiaEvent("2026-01-01", "New Year's Day", "+40% midnight–2am; -30% daytime"),
    IndiaEvent("2026-01-13", "Lohri", "+35% UPI P2P gifting (regional)"),
    IndiaEvent(
        "2026-01-14",
        "Makar Sankranti / Pongal / Uttarayan",
        "+50% UPI gifting; -20% RTGS/NEFT",
    ),
    IndiaEvent("2026-01-23", "Netaji Subhas Chandra Bose Jayanti", "-15% regional load"),
    IndiaEvent(
        "2026-01-26",
        "Republic Day",
        "Enterprise -40%; +60% UPI/IMPS e‑commerce from midnight",
    ),
    IndiaEvent(
        "2026-01-31",
        "Month-end last working day (Jan)",
        "+80% NACH + NEFT 7–10am; RTGS surge",
    ),
    IndiaEvent(
        "2026-02-01",
        "Union Budget Day",
        "+25% banking traffic; RTGS/NEFT spikes",
    ),
    IndiaEvent(
        "2026-02-02",
        "Post-Budget settlement day",
        "+15% elevated baseline",
    ),
    IndiaEvent(
        "2026-02-14",
        "Valentine's Day",
        "+30% e‑commerce; UPI P2P gifting",
    ),
    IndiaEvent(
        "2026-02-19",
        "Maha Shivaratri",
        "-20% enterprise (partial holiday)",
    ),
    IndiaEvent(
        "2026-02-26",
        "Month-end last working day (Feb)",
        "+80% NACH salary credits 7–10am",
    ),
    IndiaEvent(
        "2026-03-14",
        "Holi",
        "-30% enterprise; +70% UPI P2P + e‑commerce",
    ),
    IndiaEvent(
        "2026-03-17",
        "Demo Day",
        "Baseline — normal Tuesday afternoon",
    ),
]


def _build_time_index() -> pd.DatetimeIndex:
    """5‑minute intervals in IST between plan start/end."""
    start = IST.localize(pd.Timestamp("2026-01-01 00:00:00"))
    end = IST.localize(pd.Timestamp("2026-03-17 23:55:00"))
    return pd.date_range(start, end, freq="5min", tz=IST)


def _weekday_weekend_factor(ts: pd.Timestamp) -> float:
    # Sunday: -45%, Saturday afternoon reduced enterprise load
    if ts.weekday() == 6:
        return 0.55
    if ts.weekday() == 5 and ts.hour >= 12:
        return 0.75
    return 1.0


def _dual_peak_cpu_base(ts: pd.Timestamp) -> float:
    """Baseline dual‑peak CPU pattern in percentage."""
    hour = ts.hour + ts.minute / 60.0
    # Morning hump 10–13, evening hump 15.5–17
    if 10 <= hour <= 13:
        return 62 + 4 * np.sin((hour - 10) / 3 * np.pi)
    if 15.5 <= hour <= 17.0:
        return 64 + 6 * np.sin((hour - 15.5) / 1.5 * np.pi)
    # Off‑peak baseline
    return 52 + 4 * np.sin((hour / 24.0) * 2 * np.pi)


def _rtgs_window_boost(ts: pd.Timestamp) -> float:
    """+40% RTGS surge 15:45–16:30 IST weekdays, hard drop at 16:30."""
    if ts.weekday() < 5:  # Mon–Fri
        if (ts.hour == 15 and ts.minute >= 45) or (ts.hour == 16 and ts.minute < 30):
            return 1.4
    return 1.0


def _event_multiplier(ts: pd.Timestamp, events_by_date: Dict[str, IndiaEvent]) -> float:
    key = ts.date().isoformat()
    evt = events_by_date.get(key)
    if not evt:
        return 1.0

    # Encode only the big levers needed for realism; not every nuance.
    if evt.name.startswith("New Year's Day"):
        if 0 <= ts.hour < 2:
            return 1.4
        return 0.7
    if evt.name.startswith("Republic Day"):
        if ts.hour < 7:
            return 1.6  # midnight sale
        # Enterprise rails closed: lower CPU from RTGS/NEFT
        return 1.2
    if "Month-end last working day" in evt.name:
        if 7 <= ts.hour < 10:
            return 1.8
    if evt.name == "Union Budget Day":
        return 1.25
    if evt.name == "Post-Budget settlement day":
        return 1.15
    if evt.name == "Valentine's Day":
        return 1.3
    if evt.name == "Maha Shivaratri":
        return 0.8
    if evt.name == "Holi":
        if 7 <= ts.hour < 23:
            # Enterprise down, UPI up: keep total elevated but not extreme.
            return 1.2
    return 1.0


def _upi_tps_from_cpu(cpu: float, boost: float) -> float:
    """UPI TPS ~ strongly correlated with CPU, matching plan anchors."""
    # Normal range 800–1200 TPS, up to 3000+ at peaks.
    base = 600 + cpu * 8  # 60% CPU → ~1080 TPS
    return base * boost * np.random.normal(1.0, 0.05)


def _boolean_rbi_breach(upi_success_rate_pct: float) -> bool:
    return upi_success_rate_pct < 99.5


def generate_synthetic_data(output_dir: str) -> None:
    """
    Generate a single consolidated CSV with all metrics for all servers and rails.
    """
    os.makedirs(output_dir, exist_ok=True)

    # Global seed for reproducible demo data
    np.random.seed(42)

    index = _build_time_index()
    events_by_date: Dict[str, IndiaEvent] = {e.date: e for e in INDIA_EVENTS}

    rows: List[Dict[str, object]] = []

    for ts in index:
        weekday_factor = _weekday_weekend_factor(ts)
        event_mult = _event_multiplier(ts, events_by_date)
        rtgs_mult = _rtgs_window_boost(ts)

        cpu_base = _dual_peak_cpu_base(ts) * weekday_factor * event_mult
        cpu_with_rtgs = cpu_base * rtgs_mult
        cpu = np.clip(cpu_with_rtgs + np.random.normal(0, 2.0), 35, 96)

        # Infra metrics
        memory_usage_gb = np.clip(16 + (cpu - 50) * 0.12 + np.random.normal(0, 0.7), 12, 32)
        jvm_heap_pct = np.clip(cpu + np.random.normal(5, 3), 40, 98)
        disk_io_mbps = np.clip(120 + cpu * 1.2 + np.random.normal(0, 10), 40, 450)
        network_throughput_gbps = np.clip(0.5 + cpu * 0.02 + np.random.normal(0, 0.05), 0.2, 8.0)

        # Application rails
        upi_tps = _upi_tps_from_cpu(cpu, event_mult)

        # NEFT: half‑hourly sawtooth weekdays & Saturday morning
        if (ts.weekday() < 5) or (ts.weekday() == 5 and ts.hour < 12):
            cycle_pos = (ts.minute % 30) / 30.0
            neft_batch_queue_depth = max(0.0, 2000 * cycle_pos * weekday_factor * event_mult)
        else:
            neft_batch_queue_depth = 0.0

        # RTGS requests — spike before cutoff, then zero after 16:30
        if ts.weekday() < 5:
            if (ts.hour == 15 and ts.minute >= 45) or (ts.hour == 16 and ts.minute < 30):
                rtgs_requests_per_min = np.random.normal(2200, 200)
            elif ts.hour >= 16 and ts.minute >= 30:
                rtgs_requests_per_min = 0.0
            else:
                rtgs_requests_per_min = np.random.normal(400, 80) * weekday_factor
        else:
            rtgs_requests_per_min = 0.0

        # IMPS: fairly flat 24×7
        imps_requests_per_min = np.random.normal(300, 40) * weekday_factor

        # NACH pending mandates — huge spike on month‑end salary mornings
        if ts.date().isoformat() in ("2026-01-31", "2026-02-26") and 7 <= ts.hour < 10:
            nach_pending_mandates = np.random.normal(80000, 5000)
        else:
            nach_pending_mandates = np.random.normal(8000, 1000) * weekday_factor

        # Latency & errors tied to CPU
        p99_latency_ms = np.clip(120 + max(0, cpu - 65) * 12 + np.random.normal(0, 20), 80, 800)
        error_rate_pct = np.clip(0.05 + max(0, cpu - 70) * 0.12 + np.random.normal(0, 0.1), 0.0, 6.0)

        payment_success_rate_pct = 99.9 - error_rate_pct * 0.8
        upi_success_rate_pct = 99.9 - error_rate_pct * 0.9

        # Circuit breaker
        if cpu > 90 or error_rate_pct > 4.0:
            circuit_breaker_state = "OPEN"
        elif cpu > 80:
            circuit_breaker_state = "HALF_OPEN"
        else:
            circuit_breaker_state = "CLOSED"

        # Business metrics
        revenue_processed_inr_cr_per_min = np.clip(
            np.random.normal(80, 10) * (cpu / 65.0) * event_mult,
            30,
            220,
        )

        if cpu > 85:
            revenue_at_risk_inr_cr = (cpu - 85) * 2.0 + np.random.normal(10, 5)
        else:
            revenue_at_risk_inr_cr = 0.0

        slo_budget_remaining_pct = np.clip(
            100 - (error_rate_pct * 0.05) - (max(0, cpu - 80) * 0.02),
            60,
            100,
        )
        if slo_budget_remaining_pct > 85:
            slo_status = "GREEN"
        elif slo_budget_remaining_pct > 70:
            slo_status = "YELLOW"
        else:
            slo_status = "RED"

        rbi_regulatory_breach_risk = _boolean_rbi_breach(upi_success_rate_pct)

        # Regional routing: Mumbai 70%, Bengaluru 30% (encoded as fractions)
        mumbai_traffic_share = 0.7
        blr_traffic_share = 0.3

        event = events_by_date.get(ts.date().isoformat())
        india_event_name = event.name if event else ""

        rows.append(
            {
                "timestamp_ist": ts,
                "india_event": india_event_name,
                "cpu_usage_pct": round(cpu, 2),
                "memory_usage_gb": round(memory_usage_gb, 2),
                "jvm_heap_pct": round(jvm_heap_pct, 2),
                "disk_io_mbps": round(disk_io_mbps, 2),
                "network_throughput_gbps": round(network_throughput_gbps, 3),
                "upi_tps": round(upi_tps, 1),
                "neft_batch_queue_depth": round(neft_batch_queue_depth, 1),
                "rtgs_requests_per_min": round(rtgs_requests_per_min, 1),
                "imps_requests_per_min": round(imps_requests_per_min, 1),
                "nach_pending_mandates": round(nach_pending_mandates, 1),
                "p99_latency_ms": round(p99_latency_ms, 1),
                "error_rate_pct": round(error_rate_pct, 3),
                "payment_success_rate_pct": round(payment_success_rate_pct, 3),
                "upi_success_rate_pct": round(upi_success_rate_pct, 3),
                "circuit_breaker_state": circuit_breaker_state,
                "revenue_processed_inr_cr_per_min": round(
                    revenue_processed_inr_cr_per_min, 2
                ),
                "revenue_at_risk_inr_cr": round(revenue_at_risk_inr_cr, 2),
                "slo_budget_remaining_pct": round(slo_budget_remaining_pct, 2),
                "slo_status": slo_status,
                "rbi_regulatory_breach_risk": bool(rbi_regulatory_breach_risk),
                "mumbai_traffic_share": mumbai_traffic_share,
                "bengaluru_traffic_share": blr_traffic_share,
            }
        )

    df = pd.DataFrame(rows)

    output_path = os.path.join(output_dir, "synthetic_metrics_2026Q1_india.csv")
    df.to_csv(output_path, index=False)

    print(
        f"Synthetic data generated: {len(df)} rows written to {output_path} "
        f"(from {df['timestamp_ist'].min()} to {df['timestamp_ist'].max()})"
    )


