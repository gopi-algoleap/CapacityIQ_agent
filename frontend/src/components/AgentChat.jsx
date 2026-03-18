import React, { useEffect, useRef } from 'react';
import { formatISTTime } from '../utils/formatters';

const AGENT_COLORS = {
  orchestrator: '#f59e0b',
  ingestion: '#3b82f6',
  forecasting: '#8b5cf6',
  anomaly: '#f97316',
  scenario: '#f97316',
  explanation: '#22d3ee',
  reporting: '#10b981',
  system: '#9ca3af',
  error: '#ef4444',
};

function AgentChat({
  messages,
  isStreaming,
  isComplete,
  error,
  currentScenario,
  getAgentEmoji,
  onRetry,
}) {
  const listRef = useRef(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  const statusLabel = isStreaming
    ? '● LIVE'
    : isComplete
    ? '✓ Complete'
    : 'Waiting...';

  const statusClass = isStreaming
    ? 'text-emerald-400'
    : isComplete
    ? 'text-emerald-500'
    : 'text-slate-500';

  return (
    <div className="flex h-full flex-col rounded-lg border border-slate-800 bg-[#0a0e1a]">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
        <div className="text-sm font-semibold text-slate-100">
          🧠 Agent Reasoning Stream
        </div>
        <div className={`text-xs font-medium ${statusClass}`}>
          {isStreaming && (
            <span className="mr-1 inline-flex h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          )}
          {statusLabel}
        </div>
      </div>

      {/* Message list */}
      <div
        ref={listRef}
        className="chart-container flex-1 space-y-2 overflow-y-auto px-4 py-3"
      >
        {(!messages || messages.length === 0) && (
          <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-500">
            <div className="mb-1">
              Select a scenario below to activate the agent pipeline.
            </div>
            <div className="text-[11px] text-slate-600">
              Orchestrator → Ingestion → Forecasting → Anomaly → Scenario →
              Explanation → Reporting
            </div>
          </div>
        )}

        {messages?.map((msg) => {
          const emoji = getAgentEmoji ? getAgentEmoji(msg.type) : '🔄';
          const color = AGENT_COLORS[msg.type] ?? '#9ca3af';
          const text = msg.text || '';

          let highlightClass = '';
          if (
            text.includes('⚠️') ||
            text.toUpperCase().includes('BREACH') ||
            text.toUpperCase().includes('CRITICAL')
          ) {
            highlightClass =
              'bg-red-500/5 border-l-2 border-red-500/80';
          } else if (
            text.toUpperCase().includes('RECOMMENDATION') ||
            text.includes('📋')
          ) {
            highlightClass =
              'bg-amber-500/5 border-l-2 border-amber-500/80';
          } else if (text.includes('✅')) {
            highlightClass =
              'bg-emerald-500/5 border-l-2 border-emerald-500/70';
          }

          const ts = msg.timestamp ? formatISTTime(msg.timestamp) : '';

          return (
            <div
              key={msg.id}
              className={`agent-message flex items-start gap-2 rounded-md bg-slate-900/40 px-3 py-2 text-sm text-slate-100 ${highlightClass}`}
            >
              <div className="mt-0.5 text-base">{emoji}</div>
              <div className="flex flex-1 flex-col gap-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em]"
                    style={{
                      color,
                      backgroundColor: 'rgba(15,23,42,0.9)',
                    }}
                  >
                    {msg.agentName || msg.type}
                  </span>
                  <span className="text-[10px] text-slate-500">{ts}</span>
                </div>
                <div className="text-sm leading-relaxed">
                  {text}
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {isStreaming && (
          <div className="mt-2 flex items-center gap-1 px-3 pb-1 text-xs text-slate-500">
            <span>Agents thinking</span>
            <span className="flex gap-1">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-500" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-500 delay-150" />
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-500 delay-300" />
            </span>
          </div>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className="border-t border-red-500/40 bg-red-500/10 px-4 py-2 text-xs text-red-300">
          <div className="mb-1 font-semibold">Agent Pipeline Error</div>
          <div className="mb-2">{error}</div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-md border border-red-400/60 px-2 py-1 text-[11px] font-medium text-red-100 hover:bg-red-500/20"
            >
              Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default AgentChat;

