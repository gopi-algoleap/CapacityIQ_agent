import React from 'react';
import {
  formatINRCrore,
  formatTPS,
  formatPct,
  clampCPUColor,
  getRBIStatusConfig,
} from '../utils/formatters';
import { RAIL_COLORS } from '../constants/scenarios';

function SkeletonLine() {
  return (
    <div className="h-3 w-24 animate-pulse rounded-full bg-slate-700/70" />
  );
}

function KPICard({ children, accentColor }) {
  return (
    <div className="relative flex gap-3 rounded-lg border border-white/5 bg-[#111827] p-4">
      {accentColor && (
        <div
          className="absolute left-0 top-3 h-8 w-1 rounded-r-full"
          style={{ backgroundColor: accentColor }}
        />
      )}
      <div className="ml-2 flex-1">{children}</div>
    </div>
  );
}

function KPITiles({ kpis, isLoading }) {
  const rbiCfg = getRBIStatusConfig(kpis?.upiSuccessRate, kpis?.cpuPct);

  const rails = ['UPI', 'NEFT', 'RTGS', 'IMPS', 'NACH'];
  const activeRails = kpis?.activeRails || rails;

  return (
    <div className="flex flex-col gap-3">
      {/* 1. UPI TPS */}
      <KPICard accentColor={RAIL_COLORS.UPI}>
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">
            <span className="kpi-pulse">Live</span> UPI Transactions/sec
          </div>
          <span className="text-[10px] text-slate-500">NPCI Rail</span>
        </div>
        <div className="mt-2 font-mono text-2xl" style={{ color: '#f59e0b' }}>
          {isLoading ? (
            <SkeletonLine />
          ) : (
            <span key={kpis?.upiTPS} className="kpi-flash inline-block px-1">
              {formatTPS(kpis?.upiTPS)}
            </span>
          )}
        </div>
      </KPICard>

      {/* 2. Infrastructure */}
      <KPICard accentColor={clampCPUColor(kpis?.cpuPct)}>
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">
          Infrastructure
        </div>
        <div className="mt-2 space-y-2">
          {/* CPU */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
              <span>CPU</span>
              <span className="font-mono">
                {isLoading ? (
                  <SkeletonLine />
                ) : (
                  <span
                    key={kpis?.cpuPct}
                    className="kpi-flash inline-block px-1"
                  >
                    {`${kpis?.cpuPct ?? 0}%`}
                  </span>
                )}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-1.5 rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, kpis?.cpuPct ?? 0)}%`,
                  backgroundColor: clampCPUColor(kpis?.cpuPct),
                }}
              />
            </div>
          </div>
          {/* Memory */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
              <span>Memory</span>
              <span className="font-mono">
                {isLoading ? (
                  <SkeletonLine />
                ) : (
                  <span
                    key={kpis?.memoryPct}
                    className="kpi-flash inline-block px-1"
                  >
                    {`${kpis?.memoryPct ?? 0}%`}
                  </span>
                )}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-1.5 rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, kpis?.memoryPct ?? 0)}%`,
                  backgroundColor: '#3b82f6',
                }}
              />
            </div>
          </div>
          <div className="pt-1 text-[11px] font-mono text-slate-500">
            Mumbai: {kpis?.podCountMum ?? 0} pods | Bengaluru:{' '}
            {kpis?.podCountBlr ?? 0} pods
          </div>
        </div>
      </KPICard>

      {/* 3. Revenue per minute */}
      <KPICard accentColor="#10b981">
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">
          Revenue Processed
        </div>
        <div className="mt-2 font-mono text-2xl" style={{ color: '#10b981' }}>
          {isLoading ? (
            <SkeletonLine />
          ) : (
            <span
              key={kpis?.revPerMinCr}
              className="kpi-flash inline-block px-1"
            >
              {`${formatINRCrore(kpis?.revPerMinCr)}/min`}
            </span>
          )}
        </div>
        <div className="mt-1 text-[11px] text-slate-400">
          Live transaction value
        </div>
      </KPICard>

      {/* 4. UPI Success Rate + RBI */}
      <KPICard accentColor={rbiCfg.color}>
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">
          UPI Success Rate
        </div>
        <div className="mt-2 flex items-center justify-between">
          <div className="font-mono text-2xl" style={{ color: rbiCfg.color }}>
            {isLoading ? (
              <SkeletonLine />
            ) : (
              <span
                key={kpis?.upiSuccessRate}
                className="kpi-flash inline-block px-1"
              >
                {formatPct(kpis?.upiSuccessRate ?? 0, 2)}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 text-right">
            <div>RBI Mandate: ≥99.5%</div>
            {!isLoading && kpis?.upiSuccessRate < 99.5 && (
              <div className="mt-0.5 text-amber-400">
                {kpis.upiSuccessRate < 99.2 ? (
                  <span className="inline-flex items-center gap-1">
                    <span className="animate-pulse">⚠️</span>
                    <span>BREACH RISK</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <span>⚠️</span>
                    <span>APPROACHING BREACH</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </KPICard>

      {/* 5. Active Rails */}
      <KPICard>
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">
          Active Payment Rails
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {rails.map((rail) => {
            const isActive = activeRails.includes(rail);
            const color = RAIL_COLORS[rail];
            return (
              <span
                key={rail}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${
                  isActive
                    ? 'border-slate-600 text-slate-100'
                    : 'border-slate-700 text-slate-500 line-through opacity-60'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: isActive ? color : '#4b5563',
                  }}
                />
                <span>{rail}</span>
              </span>
            );
          })}
        </div>
      </KPITiles>
    </div>
  );
}

export default KPITiles;

