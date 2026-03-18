const BASE_URL = '/api';

export const MOCK_KPIS = {
  upiTPS: 1840,
  cpuPct: 62,
  memoryPct: 58,
  revPerMinCr: 73.4,
  upiSuccessRate: 99.7,
  rbiStatus: 'GREEN',
  activeRails: ['UPI', 'NEFT', 'RTGS', 'IMPS', 'NACH'],
  podCountMum: 22,
  podCountBlr: 8,
};

export let isOfflineMode = false;

async function safeGet(path) {
  try {
    const res = await fetch(`${BASE_URL}${path}`);
    if (!res.ok) {
      return null;
    }
    return await res.json();
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error(`API GET ${path} failed`, e);
    return null;
  }
}

export async function fetchKPIs(scenarioId = null) {
  const scenario = scenarioId || 'baseline';
  const data = await safeGet(`/metrics/kpis?scenario=${encodeURIComponent(scenario)}`);
  return data;
}

export async function fetchChartData(scenarioId = null) {
  const scenario = scenarioId || 'baseline';
  const data = await safeGet(
    `/metrics/charts?scenario=${encodeURIComponent(scenario)}`,
  );
  return data;
}

export async function fetchScenarioMeta(scenarioId) {
  if (!scenarioId) return null;
  const data = await safeGet(`/scenarios/${encodeURIComponent(scenarioId)}`);
  return data;
}

export async function pingBackend() {
  try {
    const res = await fetch(`${BASE_URL}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export function getSSEUrl(scenarioId) {
  return `${BASE_URL}/run-scenario?scenario=${encodeURIComponent(scenarioId)}`;
}

// Initialise offline mode flag on module load
(async () => {
  const ok = await pingBackend();
  if (!ok) {
    isOfflineMode = true;
  }
})();

