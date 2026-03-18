from typing import Any, Dict

from backend.agents.anomaly_agent import run_anomaly_detection
from backend.agents.explanation_agent import run_explanation
from backend.agents.forecasting_agent import run_forecasting
from backend.agents.ingestion_agent import run_ingestion
from backend.agents.reporting_agent import run_reporting
from backend.agents.scenario_agent import run_scenario_planning
from backend.tools.action_tools import (
    assess_rbi_compliance_risk,
    calculate_revenue_at_risk,
    recommend_scaling_action,
)
from backend.tools.data_tools import get_current_metrics, get_india_event_context
from backend.tools.ml_tools import predict_cpu_60min, run_scenario


def run_orchestrator(context: Dict[str, Any]) -> Dict[str, Any]:
    """
    High-level orchestrator that follows the loop pattern from the plan:

    User selects scenario → Orchestrator analyses →
    Dispatches to Ingestion Agent → Forecasting Agent → Anomaly Agent →
    Scenario Agent (if needed) → Explanation Agent → Reporting Agent.
    """
    scenario_id = context.get("scenario", "baseline").lower()

    # Ingestion: get latest metrics + India event context
    current = get_current_metrics()
    india_event_ctx = get_india_event_context(current["timestamp_ist"])
    ingestion_result = run_ingestion(
        {
            **context,
            "current_metrics": current,
            "india_event_context": india_event_ctx,
        }
    )

    # Forecasting: 60‑min CPU prediction
    forecast_features = {
        "upi_tps": current.get("upi_tps", 0.0),
        "rtgs_requests_per_min": current.get("rtgs_requests_per_min", 0.0),
        "nach_pending_mandates": current.get("nach_pending_mandates", 0.0),
    }
    forecast_raw = predict_cpu_60min(forecast_features)
    forecast_result = run_forecasting(
        {**context, "forecast": forecast_raw, "current_metrics": current}
    )

    predicted_cpu = float(forecast_raw["predicted_cpu_pct_at_T_plus_60min"])
    scaling_action = recommend_scaling_action(predicted_cpu)
    revenue_risk = calculate_revenue_at_risk(predicted_cpu, duration_minutes=60)

    # Anomaly detection on recent window
    anomaly_result = run_anomaly_detection(
        {**context, "current_metrics": current, "india_event_context": india_event_ctx}
    )

    # Scenario planning only if CPU or anomalies look risky
    scenario_result: Dict[str, Any] | None = None
    if predicted_cpu >= 80 or anomaly_result:
        if scenario_id == "baseline":
            traffic_multiplier = 1.0
            rail_type = "ALL"
        elif "republic" in scenario_id:
            traffic_multiplier = 1.6
            rail_type = "UPI"
        elif "nach" in scenario_id or "salary" in scenario_id:
            traffic_multiplier = 1.8
            rail_type = "NACH"
        elif "rtgs" in scenario_id:
            traffic_multiplier = 1.4
            rail_type = "RTGS"
        elif "flash" in scenario_id:
            traffic_multiplier = 2.0
            rail_type = "ALL"
        else:
            traffic_multiplier = 1.3
            rail_type = "ALL"

        ml_scenario = run_scenario(
            traffic_multiplier=traffic_multiplier,
            duration_minutes=60,
            rail_type=rail_type,
        )
        scenario_result = run_scenario_planning(
            {
                **context,
                "ml_scenario": ml_scenario,
                "traffic_multiplier": traffic_multiplier,
                "rail_type": rail_type,
            }
        )

    # RBI compliance & explanation
    upi_success_rate = float(current.get("upi_success_rate_pct", 99.9))
    rbi_status = assess_rbi_compliance_risk(upi_success_rate)

    explanation_result = run_explanation(
        {
            **context,
            "forecast": forecast_raw,
            "scaling_action": scaling_action,
            "revenue_risk": revenue_risk,
            "rbi_status": rbi_status,
        }
    )

    # Reporting agent gets the full shared context object
    orchestrator_context = {
        "scenario": scenario_id,
        "timestamp_ist": current.get("timestamp_ist"),
        "india_event": india_event_ctx.get("india_event"),
        "active_rails": ["UPI", "IMPS"],  # simplified; could be inferred from metrics
        "ingestion_result": ingestion_result,
        "forecast_result": forecast_result,
        "anomaly_result": anomaly_result,
        "scenario_result": scenario_result,
        "explanation_result": explanation_result,
        "rbi_compliance_status": rbi_status,
        "scaling_action": scaling_action,
        "revenue_risk": revenue_risk,
    }

    reporting_summary = run_reporting(orchestrator_context)

    return {
        "orchestrator_context": orchestrator_context,
        "reporting_summary": reporting_summary,
    }


