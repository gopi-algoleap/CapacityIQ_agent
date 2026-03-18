from typing import Any, Dict

from backend.tools.data_tools import get_india_event_context
from backend.tools.ml_tools import predict_cpu_60min


def run_forecasting(context: Dict[str, Any]) -> Dict[str, Any]:
    """
    Forecasting Agent
    - Builds India-specific feature flags from the current timestamp
    - Calls `predict_cpu_60min` to get a 60‑minute CPU forecast
    - Computes a simple "time to threshold" signal
    """
    current = context.get("current_metrics", {})
    ts = current.get("timestamp_ist")
    india_ctx = get_india_event_context(ts) if ts is not None else {}

    is_rtgs_window = bool(india_ctx.get("is_rtgs_window", False))
    is_nach_batch_day = bool(india_ctx.get("is_nach_batch_day", False))

    # Very lightweight festival/holiday signals from event string
    event_name = str(india_ctx.get("india_event", "")).lower()
    is_festival_day = any(
        key in event_name
        for key in ["republic day", "holi", "valentine", "makar sankranti", "pongal"]
    )
    is_india_public_holiday = any(
        key in event_name for key in ["republic day", "new year's day", "holi"]
    )

    feature_payload = {
        "upi_tps": current.get("upi_tps", 0.0),
        "rtgs_requests_per_min": current.get("rtgs_requests_per_min", 0.0),
        "nach_pending_mandates": current.get("nach_pending_mandates", 0.0),
        "is_rtgs_window": is_rtgs_window,
        "is_nach_batch_day": is_nach_batch_day,
        "is_festival_day": is_festival_day,
        "is_india_public_holiday": is_india_public_holiday,
    }

    forecast = predict_cpu_60min(feature_payload)

    predicted_cpu = float(forecast["predicted_cpu_pct_at_T_plus_60min"])
    current_cpu = float(current.get("cpu_usage_pct", predicted_cpu))

    threshold = 85.0
    if predicted_cpu <= threshold or predicted_cpu <= current_cpu:
        time_to_threshold_min = None
    else:
        # Assume linear ramp over the next 60 minutes
        remaining = threshold - current_cpu
        step = (predicted_cpu - current_cpu) / 60.0
        time_to_threshold_min = max(0.0, remaining / step) if step > 0 else None

    return {
        "type": "forecast_summary",
        "features_used": feature_payload,
        "predicted_cpu_pct_at_T_plus_60min": predicted_cpu,
        "confidence_interval": forecast.get("confidence_interval"),
        "time_to_threshold_minutes": time_to_threshold_min,
        "threshold_cpu_pct": threshold,
    }


