import React, { useMemo } from 'react';
import Plot from 'react-plotly.js';
import { RAIL_COLORS, INDIA_EVENTS_TIMELINE } from '../constants/scenarios';
import {
  generateCPUTimeline,
  generateRailBreakdown,
  generateFeatureImportance,
  generateAnomalyTimeline,
} from '../utils/mockData';

const basePlotLayout = {
  paper_bgcolor: 'transparent',
  plot_bgcolor: 'rgba(17,24,39,0.6)',
  font: {
    family: 'JetBrains Mono, monospace',
    color: '#9ca3af',
    size: 10,
  },
  margin: { t: 30, r: 10, b: 40, l: 50 },
  xaxis: {
    gridcolor: 'rgba(255,255,255,0.05)',
    linecolor: 'rgba(255,255,255,0.1)',
  },
  yaxis: {
    gridcolor: 'rgba(255,255,255,0.05)',
    linecolor: 'rgba(255,255,255,0.1)',
  },
  legend: {
    bgcolor: 'transparent',
    font: { size: 9 },
  },
  hovermode: 'x unified',
};

function buildMockCpuTimeline() {
  const now = new Date();
  const timestamps = [];
  const actual = [];
  const predicted = [];
  const upper = [];
  const lower = [];

  const totalPoints = 48 + 12; // 4h history + 1h forecast at 5-min
  let cpu = 60;

  for (let i = totalPoints - 1; i >= 0; i -= 1) {
    const t = new Date(now.getTime() - i * 5 * 60 * 1000);
    const isForecast = i < 12;
    cpu += (Math.random() - 0.5) * 2;
    cpu = Math.min(90, Math.max(45, cpu));

    timestamps.push(t.toISOString());
    if (!isForecast) {
      actual.push(cpu);
      predicted.push(null);
      upper.push(null);
      lower.push(null);
    } else {
      actual.push(null);
      const pred = cpu + (Math.random() - 0.3) * 3;
      const hi = pred + 4;
      const lo = pred - 4;
      predicted.push(pred);
      upper.push(hi);
      lower.push(lo);
    }
  }

  return { timestamps, actual, predicted, upper, lower };
}

function buildMockRailBreakdown(activeScenario) {
  const hours = [];
  const upi = [];
  const neft = [];
  const rtgs = [];
  const imps = [];
  const nach = [];

  const holiday = activeScenario === 'republic_day' || activeScenario === 'holi_weekend';

  for (let h = 0; h < 24; h += 1) {
    hours.push(`${String(h).padStart(2, '0')}:00`);

    // UPI dual peak
    let upiBase = 900;
    if ((h >= 10 && h <= 13) || (h >= 15 && h <= 17)) {
      upiBase = 2000;
    }
    upi.push(upiBase + Math.random() * 600);

    // RTGS only around cutoff
    let rtgsVal = 50;
    if (!holiday && h === 16) {
      rtgsVal = 1800;
    } else if (!holiday && h === 15) {
      rtgsVal = 900;
    } else if (holiday) {
      rtgsVal = 0;
    }
    rtgs.push(rtgsVal);

    // NEFT sawtooth during day
    let neftVal = 0;
    if (!holiday && h >= 8 && h <= 19) {
      neftVal = 300 + ((h - 8) % 2) * 200;
    }
    neft.push(neftVal);

    // IMPS flat
    imps.push(220 + Math.random() * 40);

    // NACH low except salary-like spike at 9am
    let nachVal = 40;
    if (h === 9) nachVal = 600;
    nach.push(nachVal);
  }

  return { timestamps: hours, upi, neft, rtgs, imps, nach };
}

function buildMockFeatureImportance() {
  return [
    { feature: 'upi_tps', importance: 0.31 },
    { feature: 'error_trend_12period', importance: 0.19 },
    { feature: 'is_rtgs_window', importance: 0.14 },
    { feature: 'nach_pending_mandates', importance: 0.11 },
    { feature: 'p99_latency_trend_6period', importance: 0.09 },
    { feature: 'memory_usage_gb', importance: 0.07 },
    { feature: 'is_festival_day', importance: 0.05 },
    { feature: 'is_nach_batch_day', importance: 0.04 },
  ];
}

function buildMockAnomalyTimeline() {
  const days = [];
  const cpu = [];
  const anomalies = [];

  const start = new Date('2026-01-01T00:00:00+05:30');
  const totalDays = 77;
  let val = 62;

  for (let i = 0; i < totalDays; i += 1) {
    const d = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    val += (Math.random() - 0.5) * 3;
    val = Math.max(50, Math.min(90, val));
    const iso = d.toISOString().slice(0, 10);
    days.push(iso);
    cpu.push(val);
  }

  const eventDates = [
    '2026-01-26',
    '2026-01-31',
    '2026-02-01',
    '2026-02-14',
    '2026-02-26',
    '2026-03-14',
  ];
  for (const date of eventDates) {
    const idx = days.indexOf(date);
    if (idx !== -1) {
      anomalies.push({ date, cpu: cpu[idx] + 8 });
    }
  }

  return { dates: days, cpu, anomalies };
}

function Charts({ chartData, activeScenario }) {
  const cpuTimeline = useMemo(
    () =>
      chartData?.cpuTimeline ?? generateCPUTimeline(activeScenario || 'baseline'),
    [chartData, activeScenario],
  );

  const railBreakdown = useMemo(
    () =>
      chartData?.railBreakdown ??
      generateRailBreakdown(activeScenario || 'baseline'),
    [chartData, activeScenario],
  );

  const featureImportance = useMemo(
    () =>
      chartData?.featureImportance?.length
        ? chartData.featureImportance
        : generateFeatureImportance(activeScenario || 'baseline'),
    [chartData, activeScenario],
  );

  const anomalyTimeline = useMemo(
    () =>
      chartData?.anomalyTimeline ?? generateAnomalyTimeline(activeScenario || 'baseline'),
    [chartData, activeScenario],
  );

  // CPU chart traces
  const cpuTraces = [
    {
      x: cpuTimeline.timestamps,
      y: cpuTimeline.actual,
      type: 'scatter',
      mode: 'lines',
      name: 'Actual CPU %',
      line: { color: '#10b981', width: 2 },
      hovertemplate: '%{y:.1f}%<extra>Actual</extra>',
    },
    {
      x: cpuTimeline.timestamps,
      y: cpuTimeline.predicted,
      type: 'scatter',
      mode: 'lines',
      name: 'Forecast',
      line: { color: '#f59e0b', width: 2, dash: 'dash' },
      hovertemplate: '%{y:.1f}%<extra>Forecast</extra>',
    },
    {
      x: cpuTimeline.timestamps,
      y: cpuTimeline.lower,
      type: 'scatter',
      mode: 'lines',
      line: { width: 0 },
      showlegend: false,
      hoverinfo: 'skip',
    },
    {
      x: cpuTimeline.timestamps,
      y: cpuTimeline.upper,
      type: 'scatter',
      mode: 'lines',
      fill: 'tonexty',
      fillcolor: 'rgba(245,158,11,0.1)',
      line: { width: 0 },
      showlegend: false,
      hoverinfo: 'skip',
    },
  ];

  const cpuLayout = {
    ...basePlotLayout,
    title: 'CPU Load — Actual vs Predicted (IST)',
    shapes: [
      {
        type: 'line',
        xref: 'paper',
        x0: 0,
        x1: 1,
        y0: 85,
        y1: 85,
        line: { color: '#ef4444', width: 1, dash: 'dash' },
      },
    ],
    annotations: [],
  };

  // Rail breakdown chart
  const railTraces = [
    {
      x: railBreakdown.timestamps,
      y: railBreakdown.upi,
      type: 'bar',
      name: 'UPI',
      marker: { color: RAIL_COLORS.UPI },
    },
    {
      x: railBreakdown.timestamps,
      y: railBreakdown.neft,
      type: 'bar',
      name: 'NEFT',
      marker: { color: RAIL_COLORS.NEFT },
    },
    {
      x: railBreakdown.timestamps,
      y: railBreakdown.rtgs,
      type: 'bar',
      name: 'RTGS',
      marker: { color: RAIL_COLORS.RTGS },
    },
    {
      x: railBreakdown.timestamps,
      y: railBreakdown.imps,
      type: 'bar',
      name: 'IMPS',
      marker: { color: RAIL_COLORS.IMPS },
    },
    {
      x: railBreakdown.timestamps,
      y: railBreakdown.nach,
      type: 'bar',
      name: 'NACH',
      marker: { color: RAIL_COLORS.NACH },
    },
  ];

  const railLayout = {
    ...basePlotLayout,
    barmode: 'stack',
    title: 'Payment Rail TPS — Hourly (IST)',
  };

  // Feature importance chart
  const sortedFeatures = [...featureImportance].sort(
    (a, b) => a.importance - b.importance,
  );
  const fiTraces = [
    {
      x: sortedFeatures.map((f) => f.importance),
      y: sortedFeatures.map((f) => f.feature),
      type: 'bar',
      orientation: 'h',
      marker: {
        color: sortedFeatures.map((f) =>
          f.feature === 'upi_tps' ? '#3b82f6' : '#6b7280',
        ),
      },
      name: 'Importance',
    },
  ];

  const fiLayout = {
    ...basePlotLayout,
    title: 'ML Feature Importance — CPU Drivers',
    xaxis: {
      ...basePlotLayout.xaxis,
      range: [0, 0.4],
    },
    annotations: [
      {
        x: sortedFeatures.find((f) => f.feature === 'upi_tps')?.importance || 0.31,
        y: 'upi_tps',
        xanchor: 'right',
        yanchor: 'middle',
        xshift: 10,
        text: '★ Dominant Driver',
        showarrow: false,
        font: { size: 10, color: '#f59e0b' },
      },
    ],
  };

  // Anomaly timeline chart
  const anomalyTraces = [
    {
      x: anomalyTimeline.dates,
      y: anomalyTimeline.cpu,
      type: 'scatter',
      mode: 'lines',
      name: 'Daily Avg CPU %',
      line: { color: '#10b981', width: 2 },
    },
    {
      x: anomalyTimeline.anomalies.map((a) => a.date),
      y: anomalyTimeline.anomalies.map((a) => a.cpu),
      type: 'scatter',
      mode: 'markers',
      name: 'Anomalies',
      marker: { color: '#ef4444', size: 8, symbol: 'x' },
    },
  ];

  const anomalyLayout = {
    ...basePlotLayout,
    title: 'Anomaly Timeline — Jan 1 → Mar 17, 2026 (IST)',
    xaxis: {
      ...basePlotLayout.xaxis,
      type: 'date',
    },
    shapes: [
      ...INDIA_EVENTS_TIMELINE.map((ev) => ({
        type: 'line',
        x0: ev.date,
        x1: ev.date,
        yref: 'paper',
        y0: 0,
        y1: 1,
        line: {
          color: ev.color,
          width: 1,
          dash: 'dot',
        },
      })),
      {
        type: 'line',
        x0: '2026-03-17',
        x1: '2026-03-17',
        yref: 'paper',
        y0: 0,
        y1: 1,
        line: {
          color: '#f59e0b',
          width: 1.5,
          dash: 'dash',
        },
      },
    ],
    annotations: [
      ...INDIA_EVENTS_TIMELINE.map((ev) => ({
        x: ev.date,
        yref: 'paper',
        y: 1.02,
        showarrow: false,
        text: ev.label,
        font: { size: 8, color: ev.color },
      })),
      {
        x: '2026-03-17',
        yref: 'paper',
        y: 1.05,
        showarrow: false,
        text: 'Today',
        font: { size: 9, color: '#f59e0b' },
      },
    ],
  };

  return (
    <div className="h-full rounded-lg border border-slate-800 bg-slate-900/60 p-3">
      <div className="grid h-full grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="chart-container">
          <Plot
            data={cpuTraces}
            layout={cpuLayout}
            config={{ responsive: true, displayModeBar: false }}
            style={{ width: '100%', height: '100%' }}
            useResizeHandler
          />
        </div>
        <div className="chart-container">
          <Plot
            data={railTraces}
            layout={railLayout}
            config={{ responsive: true, displayModeBar: false }}
            style={{ width: '100%', height: '100%' }}
            useResizeHandler
          />
        </div>
        <div className="chart-container">
          <Plot
            data={fiTraces}
            layout={fiLayout}
            config={{ responsive: true, displayModeBar: false }}
            style={{ width: '100%', height: '100%' }}
            useResizeHandler
          />
        </div>
        <div className="chart-container">
          <Plot
            data={anomalyTraces}
            layout={anomalyLayout}
            config={{ responsive: true, displayModeBar: false }}
            style={{ width: '100%', height: '100%' }}
            useResizeHandler
          />
        </div>
      </div>
    </div>
  );
}

export default Charts;

