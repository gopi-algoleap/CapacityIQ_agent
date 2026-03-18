import { INDIA_EVENTS_TIMELINE } from '../constants/scenarios';

function toISTISOString(date) {
  // Client is assumed to be in IST for demo; keep simple.
  return date.toISOString();
}

export function generateCPUTimeline(scenarioId = 'baseline', hoursBack = 4) {
  const now = new Date();
  const pastPoints = hoursBack * 12; // 5‑min intervals
  const futurePoints = 12;
  const total = pastPoints + futurePoints;

  const timestamps = [];
  const actual = [];
  const predicted = [];
  const upper = [];
  const lower = [];

  let cpu = 62;

  for (let i = total - 1; i >= 0; i -= 1) {
    const t = new Date(now.getTime() - i * 5 * 60 * 1000);
    const isFuture = i < futurePoints;
    const idxFromEnd = total - 1 - i;

    // Baseline evolution
    cpu += (Math.random() - 0.5) * 2;
    cpu = Math.max(50, Math.min(86, cpu));

    if (scenarioId === 'anomaly' && !isFuture && idxFromEnd === pastPoints - 6) {
      cpu = 89; // spike at T‑30min
    }
    if (scenarioId === 'republic_day') {
      cpu = 78 + Math.random() * 8; // plateau
    }
    if (scenarioId === 'flash_sale' && isFuture && idxFromEnd >= pastPoints + futurePoints - 10) {
      cpu = 93 + Math.random() * 4;
    }

    timestamps.push(toISTISOString(t));

    if (!isFuture) {
      actual.push(cpu);
      predicted.push(null);
      upper.push(null);
      lower.push(null);
    } else {
      const pred = cpu + (Math.random() - 0.3) * 2;
      const hi = pred + 8;
      const lo = pred - 8;
      actual.push(null);
      predicted.push(pred);
      upper.push(hi);
      lower.push(lo);
    }
  }

  return { timestamps, actual, predicted, upper, lower };
}

export function generateRailBreakdown(scenarioId = 'baseline') {
  const timestamps = [];
  const upi = [];
  const neft = [];
  const rtgs = [];
  const imps = [];
  const nach = [];

  for (let h = 0; h < 24; h += 1) {
    timestamps.push(`${String(h).padStart(2, '0')}:00`);

    // UPI dual peaks
    let upiVal = 900;
    if ((h >= 10 && h <= 13) || (h >= 15 && h <= 17)) upiVal = 2200;
    if (scenarioId === 'flash_sale' && h === 20) upiVal = 3200;
    upi.push(upiVal + Math.random() * 400);

    // NEFT
    let neftVal = 0;
    if (scenarioId === 'republic_day') {
      neftVal = 0;
    } else if (h >= 8 && h <= 19) {
      neftVal = 300 + ((h - 8) % 2) * 200;
    }
    neft.push(neftVal);

    // RTGS
    let rtgsVal = 0;
    if (scenarioId === 'republic_day') {
      rtgsVal = 0;
    } else if (scenarioId === 'rtgs_cutoff' && h === 16) {
      rtgsVal = 2200;
    } else if (h === 16) {
      rtgsVal = 1500;
    } else if (h === 15) {
      rtgsVal = 800;
    }
    rtgs.push(rtgsVal);

    // IMPS flat
    imps.push(220 + Math.random() * 40);

    // NACH with month‑end morning spike
    let nachVal = 40;
    if (scenarioId === 'month_end_nach' && h >= 7 && h <= 10) {
      nachVal = 600 + (h - 7) * 150;
    }
    nach.push(nachVal);
  }

  return { timestamps, upi, neft, rtgs, imps, nach };
}

export function generateFeatureImportance(scenarioId = 'baseline') {
  let base = [
    { feature: 'upi_tps', importance: 0.31 },
    { feature: 'error_trend_12period', importance: 0.19 },
    { feature: 'is_rtgs_window', importance: 0.14 },
    { feature: 'nach_pending_mandates', importance: 0.11 },
    { feature: 'p99_latency_trend_6period', importance: 0.09 },
    { feature: 'memory_usage_gb', importance: 0.07 },
    { feature: 'is_festival_day', importance: 0.05 },
    { feature: 'is_nach_batch_day', importance: 0.04 },
  ];

  if (scenarioId === 'month_end_nach') {
    base = base.map((f) => {
      if (f.feature === 'nach_pending_mandates') return { ...f, importance: 0.22 };
      if (f.feature === 'upi_tps') return { ...f, importance: 0.24 };
      return f;
    });
  }

  // Ensure upi_tps is top driver for all other scenarios
  if (scenarioId !== 'month_end_nach') {
    const maxOther = Math.max(
      ...base.filter((f) => f.feature !== 'upi_tps').map((f) => f.importance),
    );
    base = base.map((f) =>
      f.feature === 'upi_tps'
        ? { ...f, importance: Math.max(f.importance, maxOther + 0.02) }
        : f,
    );
  }

  return base.map((f) => ({
    ...f,
    isTopDriver: f.feature === 'upi_tps',
  }));
}

export function generateAnomalyTimeline() {
  const dates = [];
  const avgCPU = [];

  const start = new Date('2026-01-01T00:00:00+05:30');
  const totalDays = 77;
  let val = 62;

  const anomalyDates = [
    '2026-01-26',
    '2026-01-31',
    '2026-02-01',
    '2026-02-14',
    '2026-02-26',
    '2026-03-14',
  ];

  for (let i = 0; i < totalDays; i += 1) {
    const d = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    val += (Math.random() - 0.5) * 2.5;
    val = Math.max(50, Math.min(88, val));
    const iso = d.toISOString().slice(0, 10);
    dates.push(iso);
    if (anomalyDates.includes(iso)) {
      avgCPU.push(val + 6);
    } else {
      avgCPU.push(val);
    }
  }

  const eventAnnotations = INDIA_EVENTS_TIMELINE.map((ev) => ({
    date: ev.date,
    label: ev.label,
    color: ev.color,
  }));

  return { dates, avgCPU, anomalyDates, eventAnnotations };
}

export function getMockKPIsForScenario(scenarioId = 'baseline') {
  const all5 = ['UPI', 'NEFT', 'RTGS', 'IMPS', 'NACH'];

  const base = {
    baseline: {
      upiTPS: 1840,
      cpuPct: 62,
      memoryPct: 58,
      revPerMinCr: 73.4,
      upiSuccessRate: 99.7,
      activeRails: all5,
      podCountMum: 22,
      podCountBlr: 8,
      revenueAtRiskCr: 0,
    },
    anomaly: {
      upiTPS: 3120,
      cpuPct: 89,
      memoryPct: 74,
      revPerMinCr: 41.2,
      upiSuccessRate: 99.1,
      activeRails: ['UPI', 'IMPS'],
      podCountMum: 28,
      podCountBlr: 14,
      revenueAtRiskCr: 47.3,
    },
    republic_day: {
      upiTPS: 2240,
      cpuPct: 71,
      memoryPct: 65,
      revPerMinCr: 52.1,
      upiSuccessRate: 99.2,
      activeRails: ['UPI', 'IMPS'],
      podCountMum: 26,
      podCountBlr: 10,
      revenueAtRiskCr: 52.1,
    },
    rtgs_cutoff: {
      upiTPS: 2890,
      cpuPct: 84,
      memoryPct: 71,
      revPerMinCr: 89.3,
      upiSuccessRate: 99.3,
      activeRails: ['UPI', 'RTGS'],
      podCountMum: 30,
      podCountBlr: 14,
      revenueAtRiskCr: 31.8,
    },
    flash_sale: {
      upiTPS: 4200,
      cpuPct: 94,
      memoryPct: 83,
      revPerMinCr: 12.4,
      upiSuccessRate: 98.8,
      activeRails: ['UPI', 'IMPS'],
      podCountMum: 35,
      podCountBlr: 18,
      revenueAtRiskCr: 68.4,
    },
    month_end_nach: {
      upiTPS: 2640,
      cpuPct: 78,
      memoryPct: 69,
      revPerMinCr: 67.8,
      upiSuccessRate: 99.4,
      activeRails: ['NACH', 'UPI', 'NEFT'],
      podCountMum: 28,
      podCountBlr: 12,
      revenueAtRiskCr: 29.6,
    },
    holi_weekend: {
      upiTPS: 2190,
      cpuPct: 68,
      memoryPct: 61,
      revPerMinCr: 58.9,
      upiSuccessRate: 99.6,
      activeRails: ['UPI', 'IMPS'],
      podCountMum: 24,
      podCountBlr: 10,
      revenueAtRiskCr: 0,
    },
    forecast: {
      upiTPS: 1960,
      cpuPct: 65,
      memoryPct: 60,
      revPerMinCr: 76.2,
      upiSuccessRate: 99.6,
      activeRails: all5,
      podCountMum: 24,
      podCountBlr: 10,
      revenueAtRiskCr: 0,
    },
  };

  return base[scenarioId] || base.baseline;
}

