from typing import Any, Dict, List


def _fmt_rupees_cr(value: float) -> str:
    return f"₹{value:.1f} Cr"


def run_reporting(context: Dict[str, Any]) -> Dict[str, Any]:
    """
    Reporting Agent
    - Composes final structured briefing for the HSBC India demo
    - Ensures all monetary figures are in ₹ Crores and timestamps in IST
    - Outputs executive summary bullets, recommended actions, and chart config
    """
    scenario = context.get("scenario", "baseline")
    ts = context.get("timestamp_ist")
    india_event = context.get("india_event", "")

    current = (
        context.get("ingestion_result", {}).get("summary", {})
        if context.get("ingestion_result")
        else {}
    )
    forecast = context.get("forecast_result", {})
    anomalies = context.get("anomaly_result", {}).get("anomalies", [])
    scenario_cmp = context.get("scenario_result", {})
    explanation = context.get("explanation_result", {})
    rbi_status = context.get("rbi_compliance_status", {})
    scaling = context.get("scaling_action", {})
    revenue_risk = context.get("revenue_risk", {})

    cpu = float(current.get("cpu_usage_pct", 0.0))
    upi_tps = float(current.get("upi_tps", 0.0))
    rev_risk = float(revenue_risk.get("revenue_at_risk_inr_cr", 0.0))
    slo_status = (
        "GREEN"
        if cpu < 75
        else "YELLOW"
        if cpu < 85
        else "RED"
    )

    # Executive summary: 3 bullets
    exec_summary: List[str] = []
    exec_summary.append(
        f"At {ts} IST, CPU is {cpu:.1f}% with UPI running at {upi_tps:,.0f} TPS "
        f"during '{india_event or 'normal operations'}'."
    )

    pred_cpu = float(forecast.get("predicted_cpu_pct_at_T_plus_60min", cpu))
    time_to_thresh = forecast.get("time_to_threshold_minutes")
    if time_to_thresh is not None:
        exec_summary.append(
            f"60‑minute forecast projects CPU at {pred_cpu:.1f}%, breaching the 85% threshold "
            f"in ~{time_to_thresh:.0f} minutes if no action is taken."
        )
    else:
        exec_summary.append(
            f"60‑minute forecast keeps CPU at approximately {pred_cpu:.1f}%, "
            "within the safe band for this scenario."
        )

    rbi_status_text = rbi_status.get("status", "COMPLIANT")
    if rev_risk > 0:
        exec_summary.append(
            f"Estimated revenue at risk is {_fmt_rupees_cr(rev_risk)}, "
            f"SLO status is {slo_status}, RBI compliance status: {rbi_status_text}."
        )
    else:
        exec_summary.append(
            f"No immediate revenue at risk; SLO status is {slo_status}, "
            f"RBI compliance status: {rbi_status_text}."
        )

    # Recommended actions (prioritised)
    recs: List[str] = []
    if scaling:
        recs.append(
            f"Scale to {scaling.get('mumbai_pod_count')} pods in Mumbai and "
            f"{scaling.get('bengaluru_pod_count')} pods in Bengaluru to keep CPU below 85%."
        )
    if anomalies:
        recs.append(
            "Investigate recent anomalies correlated with UPI spikes and RTGS/NEFT windows; "
            "consider pre-scaling before predictable surges (e.g., RTGS cutoff, month-end NACH)."
        )
    if rbi_status_text == "BREACH_RISK":
        recs.append(
            "Trigger RBI compliance playbook: prioritise UPI stability, throttle non-critical traffic, "
            "and prepare an incident summary including success-rate impact."
        )

    if not recs:
        recs.append(
            "Maintain current capacity profile and continue monitoring UPI TPS and RTGS window behaviour."
        )

    # Charts to render in the UI
    charts = [
        {
            "id": "cpu_forecast",
            "title": "Actual vs Predicted CPU (last 4h + 60‑min forecast)",
        },
        {
            "id": "rail_breakdown",
            "title": "India Payment Rail Breakdown (UPI / NEFT / RTGS / IMPS / NACH)",
        },
        {
            "id": "feature_importance",
            "title": "Model Feature Importance – India Signals",
        },
        {
            "id": "anomaly_timeline",
            "title": "Anomaly Timeline with India Events Overlay",
        },
    ]

    return {
        "scenario": scenario,
        "timestamp_ist": ts,
        "india_event": india_event,
        "executive_summary": exec_summary,
        "recommended_actions": recs,
        "charts": charts,
        "raw": {
            "current": current,
            "forecast": forecast,
            "anomalies": anomalies,
            "scenario_comparison": scenario_cmp,
            "feature_explanation": explanation,
            "rbi_status": rbi_status,
            "scaling": scaling,
            "revenue_risk": revenue_risk,
        },
    }


