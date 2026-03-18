from typing import Any, Dict, List

from backend.tools.action_tools import assess_rbi_compliance_risk
from backend.tools.ml_tools import run_scenario


def run_scenario_planning(context: Dict[str, Any]) -> Dict[str, Any]:
    """
    Scenario Planning Agent
    - Accepts India-specific parameters (traffic_multiplier, duration, rail_type)
    - Builds a small comparison table across a few standard multipliers
    - Evaluates RBI compliance risk for each scenario
    """
    base_mult = float(context.get("traffic_multiplier", 1.0))
    duration = int(context.get("duration_minutes", 60))
    rail_type = str(context.get("rail_type", "ALL"))

    # Compare a baseline, the requested multiplier, and a stress case.
    multipliers = sorted({1.0, base_mult, max(base_mult * 1.5, 1.5)})

    scenarios: List[Dict[str, Any]] = []
    for m in multipliers:
        ml_result = run_scenario(
            traffic_multiplier=m, duration_minutes=duration, rail_type=rail_type
        )
        projected_cpu = float(ml_result["projected_cpu_pct"])

        # Simple traffic-light status
        if projected_cpu < 75:
            status = "GREEN"
        elif projected_cpu < 85:
            status = "YELLOW"
        else:
            status = "RED"

        # Approximate UPI success rate from CPU for RBI risk
        approx_upi_success = max(98.0, 99.9 - max(0, projected_cpu - 70) * 0.15)
        rbi = assess_rbi_compliance_risk(approx_upi_success)

        scenarios.append(
            {
                "traffic_multiplier": m,
                "rail_type": rail_type,
                "projected_cpu_pct": projected_cpu,
                "revenue_at_risk_inr_cr": ml_result["revenue_at_risk_inr_cr"],
                "status": status,
                "rbi_compliance": rbi,
            }
        )

    return {
        "type": "scenario_comparison",
        "duration_minutes": duration,
        "rail_type": rail_type,
        "rows": scenarios,
    }


