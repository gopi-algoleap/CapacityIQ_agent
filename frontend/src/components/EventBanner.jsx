import React from 'react';
import { getScenarioRailsLabel } from '../utils/formatters';

function EventBanner({ scenario }) {
  if (!scenario || !scenario.indiaEvent) return null;

  const railsLabel = getScenarioRailsLabel(scenario.railsAffected || []);
  const hasRtgsOrNeft =
    (scenario.railsAffected || []).includes('RTGS') ||
    (scenario.railsAffected || []).includes('NEFT');

  return (
    <div
      className={`w-full px-6 py-2 font-mono text-sm border-y border-amber-500/30 ${
        scenario.isHighDrama ? 'event-banner-shimmer' : ''
      }`}
      style={{
        backgroundImage:
          'linear-gradient(90deg, rgba(245,158,11,0.15), rgba(245,158,11,0.05))',
        color: '#f59e0b',
        animation: 'fadeSlideIn 0.3s ease-out',
        transform: 'translateY(0)',
      }}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="text-base">{scenario.emoji}</span>
          <span className="font-semibold">{scenario.indiaEvent}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-amber-200">
          {scenario.bannerDate && <span>{scenario.bannerDate}</span>}
          {railsLabel && <span className="opacity-80">| {railsLabel}</span>}
          {!hasRtgsOrNeft && (
            <span className="opacity-90">| ⚠️ RTGS/NEFT CLOSED</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default EventBanner;

