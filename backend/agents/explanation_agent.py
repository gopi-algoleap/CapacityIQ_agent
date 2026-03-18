from typing import Any, Dict, List

from backend.tools.ml_tools import get_feature_importance


def _format_feature_insight(name: str, weight: float) -> str:
    if name == "upi_tps":
        return (
            f"UPI TPS is the #1 CPU driver ({weight*100:.0f}% weight). "
            "UPI volumes dominate India payment rails — sustained surges here "
            "will translate almost directly into CPU pressure."
        )
    if name == "error_trend_12period":
        return (
            "Rising error trends over the last 12 periods strongly influence CPU risk. "
            "Retry storms at high load are a key driver of threshold breaches."
        )
    if name == "is_rtgs_window":
        return (
            "The RTGS pre-cutoff window is a major feature. "
            "Between 3:45pm and 4:30pm IST, predictable RTGS surges push CPU close to limits — "
            "pre-scaling by ~3:30pm IST every weekday can prevent most incidents."
        )
    if name == "nach_pending_mandates":
        return (
            "NACH pending mandates are a strong driver: salary-day batch storms "
            "create predictable morning spikes on the last working day of each month."
        )
    if name == "p99_latency_trend_6period":
        return (
            "P99 latency trends act as an early-warning signal: "
            "latency typically rises before CPU saturates, giving SREs time to react."
        )
    if name == "memory_usage_gb":
        return (
            "High memory usage contributes to risk via JVM GC pressure, particularly on the UPI stack."
        )
    return (
        f"{name} contributes additional signal to the model but is less important "
        "than the primary India-specific features."
    )


def run_explanation(context: Dict[str, Any]) -> Dict[str, Any]:
    """
    Feature Explanation Agent
    - Calls `get_feature_importance`
    - Produces India SRE-focused natural language insights
    """
    fi = get_feature_importance()
    features: List[Dict[str, Any]] = fi.get("features", [])

    explanations = [
        {
            "feature": f["name"],
            "importance": f["importance"],
            "insight": _format_feature_insight(f["name"], float(f["importance"])),
        }
        for f in features
    ]

    # Example headline insight mirroring the spec
    headline = (
        "UPI TPS is the dominant CPU driver for the HSBC India payment platform. "
        "The RTGS pre‑cutoff surge at around 4:15pm IST is a predictable daily pattern — "
        "pre‑scaling by 3:30pm IST every weekday could prevent the majority of threshold breaches."
    )

    return {
        "type": "feature_explanation",
        "headline": headline,
        "details": explanations,
    }


