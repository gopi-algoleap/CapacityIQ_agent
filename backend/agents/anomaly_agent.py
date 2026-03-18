from typing import Any, Dict, List

from backend.tools import ml_tools
from backend.tools.data_tools import get_historical_metrics


def _classify_anomaly_type(point: Dict[str, Any]) -> str:
    cpu = float(point.get("cpu_usage_pct", 0.0))
    upi = float(point.get("upi_tps", 0.0))
    neft = float(point.get("neft_batch_queue_depth", 0.0))
    nach = float(point.get("nach_pending_mandates", 0.0))
    mem = float(point.get("memory_usage_gb", 0.0))

    if cpu > 88 and upi > 2500:
        return "CPU_SPIKE_UPI_BURST"
    if neft > 1500:
        return "NEFT_QUEUE_OVERFLOW"
    if nach > 40000:
        return "NACH_BATCH_STORM"
    if mem > 28:
        return "MEMORY_LEAK"
    return "GENERIC_ANOMALY"


def _classify_severity(point: Dict[str, Any]) -> str:
    cpu = float(point.get("cpu_usage_pct", 0.0))
    upi_success = float(point.get("upi_success_rate_pct", 99.9))
    error_rate = float(point.get("error_rate_pct", 0.0))

    # RBI-specific severity
    if upi_success < 99.5:
        return "RBI_BREACH_RISK"
    if cpu > 92 or error_rate > 4.0:
        return "CRITICAL"
    if cpu > 80 or error_rate > 2.0:
        return "WARNING"
    return "INFO"


def run_anomaly_detection(context: Dict[str, Any]) -> Dict[str, Any]:
    """
    Anomaly Detection Agent
    - Looks at the last 60 minutes of data
    - Delegates raw outlier detection to `ml_tools.detect_anomalies`
    - Classifies anomalies by type and severity, including RBI_BREACH_RISK
    """
    lookback_hours = 1
    hist = get_historical_metrics(hours=lookback_hours)
    raw = ml_tools.detect_anomalies(lookback_hours=lookback_hours)

    ts_to_row: Dict[str, Dict[str, Any]] = {
        str(row["timestamp_ist"]): row for row in hist["rows"]
    }

    enriched: List[Dict[str, Any]] = []
    for pt in raw.get("anomalies", []):
        ts = str(pt.get("timestamp_ist"))
        full = {**ts_to_row.get(ts, {}), **pt}
        anomaly_type = _classify_anomaly_type(full)
        severity = _classify_severity(full)
        enriched.append(
            {
                "timestamp_ist": full.get("timestamp_ist"),
                "cpu_usage_pct": float(full.get("cpu_usage_pct", 0.0)),
                "upi_tps": float(full.get("upi_tps", 0.0)),
                "type": anomaly_type,
                "severity": severity,
            }
        )

    # Simple narrative hook for the RTGS pre‑cutoff surge
    has_rtgs_surge = any(
        a["type"] == "CPU_SPIKE_UPI_BURST" and a["timestamp_ist"]
        for a in enriched
    )

    return {
        "lookback_hours": lookback_hours,
        "anomalies": enriched,
        "rtgs_surge_detected": has_rtgs_surge,
    }


