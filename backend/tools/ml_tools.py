"""
ML tools for predictions, anomalies, and feature importance.

For now these are heuristic implementations operating directly on the
synthetic dataset; later they can be swapped to use trained models
from `backend.models.train`.
"""

from __future__ import annotations

from typing import Any, Dict, List

import numpy as np
import pandas as pd

from . import data_tools


def predict_cpu_60min(current_features: Dict[str, Any]) -> Dict[str, Any]:
    """
    Simple heuristic "Random Forest‑like" predictor using synthetic patterns:
    - Strong dependence on upi_tps
    - Additive boosts for RTGS window and NACH batch days
    """
    upi_tps = float(current_features.get("upi_tps", 1000))
    rtgs_requests = float(current_features.get("rtgs_requests_per_min", 0.0))
    nach_pending = float(current_features.get("nach_pending_mandates", 0.0))

    base_cpu = 40 + upi_tps / 40.0
    base_cpu += min(rtgs_requests / 80.0, 20.0)
    base_cpu += min(nach_pending / 8000.0, 10.0)

    # Clamp and add uncertainty band
    pred = float(np.clip(base_cpu, 35, 97))
    lower = max(30.0, pred - 6.0)
    upper = min(99.0, pred + 6.0)

    return {
        "predicted_cpu_pct_at_T_plus_60min": pred,
        "confidence_interval": [lower, upper],
        "feature_snapshot": {
            "upi_tps": upi_tps,
            "rtgs_requests_per_min": rtgs_requests,
            "nach_pending_mandates": nach_pending,
        },
    }


def run_scenario(
    traffic_multiplier: float, duration_minutes: int, rail_type: str
) -> Dict[str, Any]:
    """
    What‑if scenario: scale UPI / RTGS / NACH / ALL traffic and
    estimate resulting CPU and revenue at risk.
    """
    latest = data_tools.get_current_metrics()
    base_cpu = float(latest["cpu_usage_pct"])
    base_upi = float(latest["upi_tps"])
    base_rtgs = float(latest["rtgs_requests_per_min"])
    base_nach = float(latest["nach_pending_mandates"])

    upi = base_upi
    rtgs = base_rtgs
    nach = base_nach

    rl = rail_type.upper()
    if rl in ("UPI", "ALL"):
        upi *= traffic_multiplier
    if rl in ("RTGS", "ALL"):
        rtgs *= traffic_multiplier
    if rl in ("NACH", "ALL"):
        nach *= traffic_multiplier

    # Very rough capacity model
    projected_cpu = base_cpu + (upi - base_upi) / 40.0 + (rtgs - base_rtgs) / 80.0 + (
        nach - base_nach
    ) / 8000.0
    projected_cpu = float(np.clip(projected_cpu, 35, 99))

    # Revenue at risk similar to generator logic
    if projected_cpu > 85:
        revenue_at_risk_inr_cr = (projected_cpu - 85) * 2.0
    else:
        revenue_at_risk_inr_cr = 0.0

    return {
        "rail_type": rail_type,
        "traffic_multiplier": traffic_multiplier,
        "duration_minutes": duration_minutes,
        "projected_cpu_pct": projected_cpu,
        "revenue_at_risk_inr_cr": round(revenue_at_risk_inr_cr, 2),
    }


def detect_anomalies(lookback_hours: int = 1) -> Dict[str, Any]:
    """
    Lightweight anomaly detector:
    - Flags periods where CPU or UPI TPS deviates strongly from rolling median.
    """
    hist = data_tools.get_historical_metrics(hours=lookback_hours)
    df = pd.DataFrame(hist["rows"])
    if df.empty:
        return {"anomalies": []}

    df = df.sort_values("timestamp_ist")
    for col in ["cpu_usage_pct", "upi_tps"]:
        df[f"{col}_median"] = df[col].rolling(window=12, min_periods=6).median()
        df[f"{col}_abs_dev"] = (df[col] - df[f"{col}_median"]).abs()

    cpu_threshold = df["cpu_usage_pct_abs_dev"].median() * 3
    upi_threshold = df["upi_tps_abs_dev"].median() * 3

    mask = (df["cpu_usage_pct_abs_dev"] > cpu_threshold) | (
        df["upi_tps_abs_dev"] > upi_threshold
    )
    anomalies: List[Dict[str, Any]] = []
    for _, row in df[mask].iterrows():
        severity = "WARNING"
        if row["cpu_usage_pct"] > 90 or row["upi_tps"] > 2800:
            severity = "CRITICAL"
        anomalies.append(
            {
                "timestamp_ist": row["timestamp_ist"],
                "cpu_usage_pct": float(row["cpu_usage_pct"]),
                "upi_tps": float(row["upi_tps"]),
                "severity": severity,
            }
        )

    return {"lookback_hours": lookback_hours, "anomalies": anomalies}


def get_feature_importance() -> Dict[str, Any]:
    """
    Returns a static feature importance profile aligned with the plan.
    """
    features = [
        ("upi_tps", 0.31),
        ("error_trend_12period", 0.18),
        ("is_rtgs_window", 0.14),
        ("nach_pending_mandates", 0.12),
        ("p99_latency_trend_6period", 0.11),
        ("memory_usage_gb", 0.07),
        ("other", 0.07),
    ]
    return {
        "features": [
            {"name": name, "importance": weight} for name, weight in features
        ],
        "note": "Heuristic importances; replace with trained model outputs in Phase 5.",
    }


