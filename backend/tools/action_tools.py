"""
Action tools that translate ML outputs into scaling and risk actions.
"""

from __future__ import annotations

from typing import Any, Dict


def recommend_scaling_action(predicted_cpu: float) -> Dict[str, Any]:
    """
    Recommend pod counts for Mumbai (primary) and Bengaluru (DR) DCs.
    Very simple tiered policy for demo purposes.
    """
    cpu = float(predicted_cpu)

    if cpu < 60:
        tier = "LOW"
        mum_pods, blr_pods = 16, 8
    elif cpu < 75:
        tier = "MEDIUM"
        mum_pods, blr_pods = 24, 12
    elif cpu < 85:
        tier = "HIGH"
        mum_pods, blr_pods = 32, 16
    else:
        tier = "CRITICAL"
        mum_pods, blr_pods = 40, 20

    return {
        "predicted_cpu": cpu,
        "scaling_tier": tier,
        "mumbai_pod_count": mum_pods,
        "bengaluru_pod_count": blr_pods,
    }


def calculate_revenue_at_risk(predicted_cpu: float, duration_minutes: int) -> Dict[str, Any]:
    """
    Estimate ₹ Crore revenue at risk, reusing the rule of thumb from
    the generator: each % over 85% CPU has a linear cost.
    """
    cpu = float(predicted_cpu)
    if cpu <= 85:
        risk = 0.0
    else:
        risk = (cpu - 85) * 2.0 * (duration_minutes / 60.0)

    return {
        "predicted_cpu": cpu,
        "duration_minutes": duration_minutes,
        "revenue_at_risk_inr_cr": round(risk, 2),
    }


def assess_rbi_compliance_risk(upi_success_rate: float) -> Dict[str, Any]:
    """
    Compare UPI success rate against the RBI 99.5% mandate.
    """
    rate = float(upi_success_rate)
    threshold = 99.5
    if rate >= threshold:
        status = "COMPLIANT"
    elif rate >= threshold - 0.3:
        status = "NEAR_THRESHOLD"
    else:
        status = "BREACH_RISK"

    return {
        "upi_success_rate_pct": rate,
        "rbi_threshold_pct": threshold,
        "status": status,
        "is_breach_risk": status == "BREACH_RISK",
    }


def generate_incident_summary() -> Dict[str, Any]:
    """
    Lightweight structured template to be filled by the Reporting Agent.
    """
    return {
        "title": "HSBC India Payment Platform Incident – Draft Summary",
        "sections": {
            "executive_summary": [],
            "impact": {
                "revenue_at_risk_inr_cr": None,
                "affected_rails": [],
                "slo_status": None,
                "rbi_regulatory_breach_risk": None,
            },
            "timeline_ist": [],
            "root_cause_hypothesis": [],
            "recommended_actions": [],
        },
    }

