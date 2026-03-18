import React from 'react';
import { getRBIStatusConfig } from '../utils/formatters';

function AppHeader({ rbiStatus, timeString, dateString, isStreaming }) {
  const cfg = getRBIStatusConfig(rbiStatus?.upiSuccessRate, rbiStatus?.cpuPct);

  return (
    <header className="border-b" style={{ borderBottomColor: 'rgba(245,158,11,0.2)' }}>
      <div
        className="flex h-16 items-center justify-between px-6 py-3"
        style={{
          backgroundColor: '#0d1424',
        }}
      >
        {/* Left: Branding and title */}
        <div className="flex items-center gap-3 text-sm">
          <div className="flex items-baseline gap-1">
            <span className="text-xs font-semibold" style={{ color: '#db0011' }}>
              HSBC
            </span>
            <span className="text-xs font-medium text-white">India</span>
          </div>
          <span className="text-slate-600">|</span>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-slate-50">
              Payment Platform — AI Capacity Command Centre
            </span>
            <span className="text-[11px] text-slate-400">
              Powered by Algoleap × Claude
            </span>
          </div>
        </div>

        {/* Centre: RBI badge */}
        <div className="flex flex-1 justify-center">
          <div
            className="inline-flex min-w-[200px] items-center justify-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: cfg.bgColor,
              color: cfg.color,
            }}
          >
            <span>{cfg.emoji}</span>
            <span className="uppercase tracking-wide">RBI</span>
            <span className="text-slate-100">{cfg.label}</span>
            {cfg.status === 'RED' && (
              <span className="relative ml-1 flex h-2 w-2 items-center justify-center">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
              </span>
            )}
          </div>
        </div>

        {/* Right: IST Clock */}
        <div className="flex flex-col items-end gap-0.5">
          <span className="text-xs font-medium" style={{ color: '#f59e0b' }}>
            IST
          </span>
          <span
            className="font-mono leading-tight"
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '1.4rem',
              color: '#f59e0b',
            }}
          >
            {timeString || '--:--:--'}
          </span>
          <span className="text-[11px] text-slate-400">
            {dateString || ''}
          </span>
        </div>
      </div>
      {/* Streaming underline / progress bar */}
      <div className="h-0.5 w-full bg-slate-900">
        {isStreaming && (
          <div className="h-0.5 w-full overflow-hidden">
            <div
              className="h-full"
              style={{
                background:
                  'linear-gradient(90deg, rgba(245,158,11,0.1), rgba(245,158,11,0.8), rgba(245,158,11,0.1))',
                backgroundSize: '200% auto',
                animation: 'shimmer 15s linear infinite',
              }}
            />
          </div>
        )}
      </div>
    </header>
  );
}

export default AppHeader;

