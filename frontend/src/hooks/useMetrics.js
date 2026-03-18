import { useEffect, useState } from 'react';
import {
  getMockKPIsForScenario,
  generateCPUTimeline,
  generateRailBreakdown,
  generateFeatureImportance,
  generateAnomalyTimeline,
} from '../utils/mockData';
import { isOfflineMode } from '../services/api';

const KPI_FALLBACK = {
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

const EMPTY_CHARTS = {
  cpuTimeline: null,
  railBreakdown: null,
  featureImportance: null,
  anomalyTimeline: null,
};

export function useMetrics(scenarioId, refreshIntervalMs = 5000) {
  const [kpis, setKpis] = useState(KPI_FALLBACK);
  const [chartData, setChartData] = useState(EMPTY_CHARTS);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch KPIs on mount and on interval
  useEffect(() => {
    let cancelled = false;

    const fetchKpis = async () => {
      const effectiveScenario = scenarioId || 'baseline';

      if (isOfflineMode) {
        const mock = getMockKPIsForScenario(effectiveScenario);
        setKpis({ ...KPI_FALLBACK, ...mock });
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const query = scenarioId ? `?scenario=${encodeURIComponent(scenarioId)}` : '';
        const res = await fetch(`/api/metrics/kpis${query}`);
        if (!res.ok) throw new Error(`KPI request failed: ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        setKpis({
          ...KPI_FALLBACK,
          ...data,
        });
        setError(null);
      } catch (e) {
        console.error('Failed to fetch KPIs', e);
        if (!cancelled) {
          console.warn('Backend fetch failed, using mock data for:', effectiveScenario);
          const mock = getMockKPIsForScenario(effectiveScenario);
          setKpis({ ...KPI_FALLBACK, ...mock });
          setError('Unable to fetch latest KPIs. Showing last known values.');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchKpis();
    const id = setInterval(fetchKpis, refreshIntervalMs);

    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [scenarioId, refreshIntervalMs]);

  // Fetch charts only when scenario changes
  useEffect(() => {
    let cancelled = false;

    const fetchCharts = async () => {
      const effectiveScenario = scenarioId || 'baseline';

      if (isOfflineMode) {
        if (cancelled) return;
        setChartData({
          cpuTimeline: generateCPUTimeline(effectiveScenario),
          railBreakdown: generateRailBreakdown(effectiveScenario),
          featureImportance: generateFeatureImportance(effectiveScenario),
          anomalyTimeline: generateAnomalyTimeline(),
        });
        return;
      }

      try {
        const query = scenarioId ? `?scenario=${encodeURIComponent(scenarioId)}` : '';
        const res = await fetch(`/api/metrics/charts${query}`);
        if (!res.ok) throw new Error(`Chart request failed: ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        setChartData({
          ...EMPTY_CHARTS,
          ...data,
        });
        setError(null);
      } catch (e) {
        console.error('Failed to fetch chart data', e);
        if (!cancelled) {
          console.warn('Backend fetch failed, using mock data for:', effectiveScenario);
          setChartData({
            cpuTimeline: generateCPUTimeline(effectiveScenario),
            railBreakdown: generateRailBreakdown(effectiveScenario),
            featureImportance: generateFeatureImportance(effectiveScenario),
            anomalyTimeline: generateAnomalyTimeline(),
          });
          setError(
            (prev) => prev || 'Unable to fetch chart data. Using fallback visuals.',
          );
        }
      }
    };

    fetchCharts();

    return () => {
      cancelled = true;
    };
  }, [scenarioId]);

  return { kpis, chartData, isLoading, error };
}

