from typing import Any, Dict

from backend.tools.data_tools import get_current_metrics, get_india_event_context


def _dominant_rail(metrics: Dict[str, Any]) -> str:
    """
    Heuristic to determine which India payment rail is currently dominant.
    """
    upi = float(metrics.get("upi_tps", 0.0))
    rtgs = float(metrics.get("rtgs_requests_per_min", 0.0))
    neft = float(metrics.get("neft_batch_queue_depth", 0.0))
    imps = float(metrics.get("imps_requests_per_min", 0.0))
    nach = float(metrics.get("nach_pending_mandates", 0.0))

    scores = {
        "UPI": upi,
        "RTGS": rtgs,
        "NEFT": neft,
        "IMPS": imps,
        "NACH": nach,
    }
    # Choose the rail with the highest (scaled) activity
    dominant = max(scores.items(), key=lambda kv: kv[1])[0]
    return dominant


def run_ingestion(context: Dict[str, Any]) -> Dict[str, Any]:
    """
    Ingestion Agent:
    - Pulls latest metrics from the synthetic data store
    - Enriches with India event calendar context
    - Notes which payment rail is dominant right now
    """
    metrics = context.get("current_metrics") or get_current_metrics()
    india_event_ctx = context.get("india_event_context") or get_india_event_context(
        metrics["timestamp_ist"]
    )

    rail = _dominant_rail(metrics)

    summary = {
        "timestamp_ist": metrics["timestamp_ist"],
        "india_event": india_event_ctx.get("india_event", ""),
        "dominant_rail": rail,
        "cpu_usage_pct": float(metrics.get("cpu_usage_pct", 0.0)),
        "upi_tps": float(metrics.get("upi_tps", 0.0)),
        "rtgs_requests_per_min": float(metrics.get("rtgs_requests_per_min", 0.0)),
        "neft_batch_queue_depth": float(metrics.get("neft_batch_queue_depth", 0.0)),
        "imps_requests_per_min": float(metrics.get("imps_requests_per_min", 0.0)),
        "nach_pending_mandates": float(metrics.get("nach_pending_mandates", 0.0)),
    }

    return {
        "type": "ingestion_summary",
        "summary": summary,
        "raw_metrics": metrics,
        "india_event_context": india_event_ctx,
    }


