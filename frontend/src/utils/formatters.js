export function formatINRCrore(value, decimals = 1) {
  if (value == null || Number.isNaN(value)) return '₹0 Cr';
  const num = Number(value);

  if (num < 1) {
    const lakhs = Math.round(num * 100);
    return `₹${lakhs} L`;
  }

  return `₹${num.toFixed(decimals)} Cr`;
}

export function formatTPS(value) {
  if (value == null || Number.isNaN(value)) return '0 TPS';
  const num = Number(value);
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K TPS`;
  }
  return `${Math.round(num)} TPS`;
}

export function formatPct(value, decimals = 1) {
  if (value == null || Number.isNaN(value)) return '0%';
  const num = Number(value);
  return `${num.toFixed(decimals)}%`;
}

export function getRBIStatusConfig(upiSuccessRate, cpu) {
  const upi = Number(upiSuccessRate ?? 0);
  const cpuPct = Number(cpu ?? 0);

  // RED: highest priority
  if (upi < 99.2 || cpuPct >= 85) {
    return {
      status: 'RED',
      label: 'Breach Risk',
      emoji: '🔴',
      color: '#ef4444',
      bgColor: 'rgba(239,68,68,0.15)',
    };
  }

  // GREEN
  if (upi >= 99.5 && cpuPct < 75) {
    return {
      status: 'GREEN',
      label: 'RBI Compliant',
      emoji: '🟢',
      color: '#10b981',
      bgColor: 'rgba(16,185,129,0.15)',
    };
  }

  // YELLOW
  return {
    status: 'YELLOW',
    label: 'Monitor Closely',
    emoji: '🟡',
    color: '#f59e0b',
    bgColor: 'rgba(245,158,11,0.15)',
  };
}

export function formatISTTime(date) {
  const d = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(d);
}

export function formatISTDateTime(date) {
  const d = date instanceof Date ? date : new Date(date);
  const dateFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const datePart = dateFormatter.format(d);
  const timePart = timeFormatter.format(d);
  return `${datePart}, ${timePart} IST`;
}

export function getScenarioRailsLabel(railsAffected) {
  if (!railsAffected || !railsAffected.length) return '';
  return railsAffected.join(' · ');
}

export function clampCPUColor(cpuPct) {
  const cpu = Number(cpuPct ?? 0);
  if (cpu < 65) return '#10b981';
  if (cpu < 75) return '#f59e0b';
  if (cpu < 85) return '#f97316';
  return '#ef4444';
}

