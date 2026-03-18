import React, { useEffect, useMemo, useState } from 'react';

import AppHeader from './components/AppHeader';
import EventBanner from './components/EventBanner';
import KPITiles from './components/KPITiles';
import AgentChat from './components/AgentChat';
import Charts from './components/Charts';
import ScenarioPanel from './components/ScenarioPanel';
import BackendStatus from './components/BackendStatus';
import { useISTClock } from './hooks/useISTClock';
import { useAgentStream } from './hooks/useAgentStream';
import { useMetrics } from './hooks/useMetrics';
import { SCENARIOS } from './constants/scenarios';
import { getRBIStatusConfig } from './utils/formatters';
import { isOfflineMode } from './services/api';

function App() {
  const [activeScenarioId, setActiveScenarioId] = useState(null);

  const activeScenario = useMemo(
    () => SCENARIOS.find((s) => s.id === activeScenarioId) || null,
    [activeScenarioId],
  );

  const { timeString, dateString } = useISTClock();

  const {
    messages,
    isStreaming,
    isComplete,
    error,
    currentScenario,
    startScenario,
    clearMessages,
    getAgentEmoji,
  } = useAgentStream();

  const { kpis, chartData, isLoading } = useMetrics(activeScenarioId);
  const rbiStatus = getRBIStatusConfig(
    kpis?.upiSuccessRate ?? 99.7,
    kpis?.cpuPct ?? 62,
  );

  useEffect(() => {
    // Console checklist for quick manual smoke testing
    // See frontend/SMOKE_TEST.md for full details.
    // eslint-disable-next-line no-console
    console.log('SMOKE TEST — Phase 4 Frontend Checklist:');
    // eslint-disable-next-line no-console
    console.log('1) IST clock ticks every second with no UTC leakage');
    // eslint-disable-next-line no-console
    console.log('2) RBI badge visible and GREEN on baseline load');
    // eslint-disable-next-line no-console
    console.log('3) Baseline, Republic Day, Flash Sale scenarios stream agent messages and update KPIs/charts');
    // eslint-disable-next-line no-console
    console.log('4) Feature importance chart shows upi_tps as ★ Dominant Driver');
    // eslint-disable-next-line no-console
    console.log('5) Offline mode still runs full demo with mock data');
  }, []);

  useEffect(() => {
    const base = 'HSBC India — AI Capacity Command Centre';
    if (activeScenario) {
      document.title = `${activeScenario.emoji} ${activeScenario.label} | ${base}`;
    } else {
      document.title = base;
    }
  }, [activeScenario]);

  const handleSelectScenario = (scenarioId) => {
    const scenario = SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) return;
    setActiveScenarioId(scenarioId);
    startScenario(scenarioId);
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-navy text-white">
      {isOfflineMode && (
        <div className="w-full bg-amber-500/20 px-4 py-1 text-center text-[11px] font-medium text-amber-300">
          ⚠️ Offline Mode — Backend unreachable. Showing demo mock data.
        </div>
      )}

      <AppHeader
        rbiStatus={rbiStatus}
        timeString={timeString}
        dateString={dateString}
        isStreaming={isStreaming}
      />
      <EventBanner scenario={activeScenario} />

      {/* Main three-panel area */}
      <div
        className="flex flex-1 overflow-hidden"
        style={{ minHeight: 0 }}
      >
        {/* Left: KPI tiles */}
        <div className="w-64 flex-shrink-0 overflow-y-auto border-r border-white/5 p-3">
          <KPITiles kpis={kpis} isLoading={isLoading} />
        </div>

        {/* Centre: Agent reasoning stream */}
        <div className="flex flex-1 flex-col overflow-hidden border-r border-white/5">
          <AgentChat
            messages={messages}
            isStreaming={isStreaming}
            isComplete={isComplete}
            error={error}
            currentScenario={currentScenario}
            getAgentEmoji={getAgentEmoji}
            onRetry={clearMessages}
          />
        </div>

        {/* Right: Charts */}
        <div className="w-[520px] flex-shrink-0 overflow-y-auto p-3">
          <Charts chartData={chartData} activeScenario={activeScenarioId} />
        </div>
      </div>

      {/* Bottom: Scenario panel */}
      <ScenarioPanel
        activeScenarioId={activeScenarioId}
        onSelectScenario={handleSelectScenario}
        isStreaming={isStreaming}
      />
      <BackendStatus />
    </div>
  );
}

export default App;

