export const SCENARIOS = [
  {
    id: 'baseline',
    label: 'Baseline',
    emoji: '📊',
    trafficMultiplier: 1.0,
    railsAffected: ['UPI', 'NEFT', 'RTGS', 'IMPS', 'NACH'],
    description: 'Normal Wednesday 2pm IST — all rails healthy',
    indiaEvent: null,
    isHighDrama: false,
  },
  {
    id: 'anomaly',
    label: 'Anomaly',
    emoji: '⚠️',
    trafficMultiplier: 1.0,
    railsAffected: ['UPI', 'IMPS'],
    description: 'GC storm during UPI batch processing — CPU spike 65→93%',
    indiaEvent: 'UPI Batch GC Storm',
    isHighDrama: true,
  },
  {
    id: 'forecast',
    label: 'Forecast',
    emoji: '🔮',
    trafficMultiplier: 1.6,
    railsAffected: ['UPI', 'NEFT', 'RTGS'],
    description: '60-minute advance warning: 9am–11am IST morning ramp',
    indiaEvent: 'Pre-market ramp',
    isHighDrama: false,
  },
  {
    id: 'republic_day',
    label: 'Republic Day Sale',
    emoji: '🎆',
    trafficMultiplier: 1.6,
    railsAffected: ['UPI', 'IMPS'],
    description:
      'Jan 26 — RTGS/NEFT CLOSED. Amazon/Flipkart sale. +60% UPI/IMPS',
    indiaEvent:
      'Republic Day (national holiday) — RTGS/NEFT CLOSED | UPI/IMPS only',
    isHighDrama: true,
    bannerDate: 'Jan 26 2026',
  },
  {
    id: 'month_end_nach',
    label: 'Month-End NACH',
    emoji: '💰',
    trafficMultiplier: 1.8,
    railsAffected: ['NACH', 'UPI', 'NEFT'],
    description:
      'Last working day — NACH salary credits + NEFT bulk. +80% step surge 7am–10am',
    indiaEvent: 'Month-End NACH Salary Credits — 31 Jan 2026',
    isHighDrama: true,
  },
  {
    id: 'holi_weekend',
    label: 'Holi Weekend',
    emoji: '🎨',
    trafficMultiplier: 1.7,
    railsAffected: ['UPI', 'IMPS'],
    description:
      'Mar 14 Holi — enterprise -30%, UPI P2P gifting +70%',
    indiaEvent:
      'Holi Festival (national holiday) — UPI P2P gifting surge',
    isHighDrama: false,
  },
  {
    id: 'rtgs_cutoff',
    label: 'RTGS Cutoff',
    emoji: '⏰',
    trafficMultiplier: 2.2,
    railsAffected: ['RTGS', 'UPI'],
    description:
      '4:30pm IST — RTGS closes. 15-min surge +120%. Hard stop at 4:30pm.',
    indiaEvent: 'RBI RTGS Settlement Cutoff — 16:30 IST',
    isHighDrama: true,
  },
  {
    id: 'flash_sale',
    label: 'Flash Sale',
    emoji: '⚡',
    trafficMultiplier: 3.0,
    railsAffected: ['UPI', 'IMPS'],
    description:
      'Meesho/Myntra 10-min flash sale — +200%. Circuit breaker risk.',
    indiaEvent: 'Flash Sale Emergency — Circuit Breaker Risk',
    isHighDrama: true,
  },
];

export const RBI_THRESHOLDS = {
  upiSuccessRateMin: 99.5,
  cpuWarning: 75,
  cpuCritical: 85,
  latencyWarnMs: 500,
};

export const RAIL_COLORS = {
  UPI: '#3b82f6',
  NEFT: '#8b5cf6',
  RTGS: '#f59e0b',
  IMPS: '#10b981',
  NACH: '#ef4444',
};

export const INDIA_EVENTS_TIMELINE = [
  { date: '2026-01-26', label: 'Republic Day Sale', color: '#f59e0b' },
  { date: '2026-01-31', label: 'Month-End NACH', color: '#ef4444' },
  { date: '2026-02-01', label: 'Union Budget', color: '#8b5cf6' },
  { date: '2026-02-14', label: "Valentine's Day", color: '#ec4899' },
  { date: '2026-02-26', label: 'Month-End NACH', color: '#ef4444' },
  { date: '2026-03-14', label: 'Holi', color: '#f97316' },
];

