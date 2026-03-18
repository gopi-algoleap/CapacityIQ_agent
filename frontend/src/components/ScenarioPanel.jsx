import React from 'react';
import { SCENARIOS } from '../constants/scenarios';
import { getScenarioRailsLabel } from '../utils/formatters';

function ScenarioPanel({ activeScenarioId, onSelectScenario, isStreaming }) {
  const activeScenario =
    SCENARIOS.find((s) => s.id === activeScenarioId) || null;

  const handleSelect = (id) => {
    if (isStreaming && id !== activeScenarioId) return;
    if (onSelectScenario) onSelectScenario(id);
  };

  return (
    <div
      className="w-full border-t px-6 py-4"
      style={{
        borderTopColor: 'rgba(245,158,11,0.15)',
        backgroundColor: '#0d1424',
      }}
    >
      <div className="flex flex-col gap-2">
        <div className="text-[10px] font-mono uppercase tracking-[0.18em]" style={{ color: '#f59e0b' }}>
          Demo Scenarios
        </div>

        {activeScenario && (
          <div className="agent-message text-[11px] font-mono text-amber-300">
            {activeScenario.emoji} {activeScenario.label} —{' '}
            {activeScenario.description}{' '}
            {typeof activeScenario.trafficMultiplier === 'number' && (
              <>
                | Traffic:{' '}
                {`+${Math.round(
                  (activeScenario.trafficMultiplier - 1) * 100,
                )}%`}{' '}
              </>
            )}
            | Rails:{' '}
            {getScenarioRailsLabel(activeScenario.railsAffected || [])}
          </div>
        )}

        <div className="mt-1 grid grid-cols-2 gap-2 overflow-x-auto md:grid-cols-4">
          {SCENARIOS.map((scenario) => {
            const isActive = scenario.id === activeScenarioId;
            const disabled = isStreaming && !isActive;

            const baseClasses =
              'relative inline-flex items-center justify-center rounded-full border px-3 py-2 text-xs font-medium transition transform';

            const stateClasses = isActive
              ? 'border-amber-400 text-amber-300 shadow-[0_0_0_1px_rgba(245,158,11,0.3)] bg-[rgba(245,158,11,0.15)]'
              : 'border-white/10 text-slate-100 bg-[#1a2235] hover:bg-white/5 hover:border-amber-400 hover:scale-[1.02]';

            const dramaAccent =
              scenario.isHighDrama && !isActive
                ? 'before:absolute before:left-0 before:top-1.5 before:h-5 before:w-0.5 before:rounded-full before:bg-amber-500/80'
                : '';

            const disabledClasses = disabled
              ? 'cursor-not-allowed opacity-40 hover:scale-100 hover:border-white/10 hover:bg-[#1a2235]'
              : 'cursor-pointer';

            return (
              <button
                key={scenario.id}
                type="button"
                role="button"
                tabIndex={0}
                title={scenario.description}
                onClick={() => handleSelect(scenario.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelect(scenario.id);
                  }
                }}
                className={`${baseClasses} ${stateClasses} ${dramaAccent} ${disabledClasses}`}
              >
                <span className="mr-1 text-base">{scenario.emoji}</span>
                <span>{scenario.label}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-between text-[10px] text-slate-500">
          <span>HSBC India × Algoleap × Claude</span>
          <span className="text-right">
            <span className="text-amber-400">30-min demo</span>
            <span className="mx-1 text-slate-600">|</span>
            <span>Jan 1 – Mar 17, 2026 | IST</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export default ScenarioPanel;

