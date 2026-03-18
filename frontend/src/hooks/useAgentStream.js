import { useCallback, useRef, useState } from 'react';
import { SCENARIOS } from '../constants/scenarios';
import { isOfflineMode } from '../services/api';

const EMOJI_MAP = {
  orchestrator: '🤖',
  ingestion: '📊',
  forecasting: '🔮',
  anomaly: '⚠️',
  scenario: '⚡',
  explanation: '💡',
  reporting: '📋',
  system: '🗓️',
  error: '❌',
};

const MOCK_SCRIPTS = {
  republic_day: [
    {
      type: 'agent_message',
      agent: 'orchestrator',
      delayMs: 300,
      text:
        '🤖 Orchestrator: Analysing Republic Day Sale scenario for HSBC India...',
    },
    {
      type: 'agent_message',
      agent: 'system',
      delayMs: 800,
      text:
        '🗓️ India Event Context: Republic Day (national holiday) — RTGS/NEFT closed today',
    },
    {
      type: 'agent_message',
      agent: 'ingestion',
      delayMs: 1400,
      text:
        '📊 Dispatching to Ingestion Agent → fetching current metrics (IST: 14:00)',
    },
    {
      type: 'agent_message',
      agent: 'ingestion',
      delayMs: 2200,
      text:
        '✅ Ingestion Agent: Active rails: UPI, IMPS only. CPU 71%, UPI TPS 2,240',
    },
    {
      type: 'agent_message',
      agent: 'forecasting',
      delayMs: 2800,
      text:
        '🔮 Dispatching to Forecasting Agent → running 60-min prediction',
    },
    {
      type: 'agent_message',
      agent: 'forecasting',
      delayMs: 4000,
      text:
        '✅ Forecasting Agent: Predicted CPU at T+60min = 87.4% ⚠️ ABOVE THRESHOLD',
    },
    {
      type: 'agent_message',
      agent: 'system',
      delayMs: 4500,
      text:
        '⚠️ RBI Check: UPI success rate 99.2% — approaching 99.5% mandate threshold',
    },
    {
      type: 'agent_message',
      agent: 'scenario',
      delayMs: 5200,
      text:
        '⚡ Dispatching to Scenario Agent → evaluating +60% e-commerce traffic',
    },
    {
      type: 'agent_message',
      agent: 'scenario',
      delayMs: 6800,
      text:
        '✅ Scenario Agent: Revenue at risk ₹52 Cr. Scale to 35 pods (Mum) + 18 pods (Blr)',
    },
    {
      type: 'agent_message',
      agent: 'explanation',
      delayMs: 7400,
      text:
        '💡 Dispatching to Explanation Agent → analysing top CPU drivers',
    },
    {
      type: 'agent_message',
      agent: 'explanation',
      delayMs: 8800,
      text:
        '✅ Explanation Agent: UPI TPS is #1 driver (31%). P2P gifting + e-commerce payments.',
    },
    {
      type: 'agent_message',
      agent: 'reporting',
      delayMs: 9600,
      text:
        '📋 Orchestrator: RECOMMENDATION: Pre-scale by 13:30 IST. Alert SRE on-call (Bengaluru DR ready).',
    },
    {
      type: 'complete',
      agent: 'orchestrator',
      delayMs: 10000,
      text: '',
    },
  ],
};

// Abbreviated scripts for other scenarios
['baseline', 'anomaly', 'forecast', 'month_end_nach', 'holi_weekend', 'rtgs_cutoff', 'flash_sale'].forEach(
  (id) => {
    if (MOCK_SCRIPTS[id]) return;
    const scenario = SCENARIOS.find((s) => s.id === id);
    const label = scenario?.label || id;
    MOCK_SCRIPTS[id] = [
      {
        type: 'agent_message',
        agent: 'orchestrator',
        delayMs: 300,
        text: `🤖 Orchestrator: Analysing ${label} scenario for HSBC India...`,
      },
      {
        type: 'agent_message',
        agent: 'ingestion',
        delayMs: 1200,
        text:
          '📊 Ingestion Agent: Latest metrics loaded, India event context enriched.',
      },
      {
        type: 'agent_message',
        agent: 'forecasting',
        delayMs: 2200,
        text:
          '🔮 Forecasting Agent: 60-min CPU prediction computed using India-specific features.',
      },
      {
        type: 'agent_message',
        agent: 'scenario',
        delayMs: 3200,
        text:
          '⚡ Scenario Agent: Evaluated traffic multiplier and revenue-at-risk in ₹ Crores.',
      },
      {
        type: 'agent_message',
        agent: 'reporting',
        delayMs: 4200,
        text:
          '📋 Orchestrator: RECOMMENDATION: Adjust capacity and monitor RBI compliance badge.',
      },
      {
        type: 'complete',
        agent: 'orchestrator',
        delayMs: 4600,
        text: '',
      },
    ];
  },
);

export function useAgentStream() {
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState(null);
  const [currentScenario, setCurrentScenario] = useState(null);

  const sourceRef = useRef(null);
  const timeoutsRef = useRef([]);

  const closeSource = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.close();
      sourceRef.current = null;
    }
  }, []);

  const getAgentEmoji = useCallback((agentType) => {
    return EMOJI_MAP[agentType] ?? '🔄';
  }, []);

  const simulateStream = useCallback(
    (scenarioId) => {
      const script =
        MOCK_SCRIPTS[scenarioId] || MOCK_SCRIPTS.baseline || [];

      // Clear any existing timeouts
      timeoutsRef.current.forEach((id) => clearTimeout(id));
      timeoutsRef.current = [];

      let cumulative = 0;
      script.forEach((step) => {
        cumulative += step.delayMs || 0;
        const timeoutId = setTimeout(() => {
          if (step.type === 'agent_message') {
            const msg = {
              id: `${Date.now()}-${Math.random()}`,
              type: step.agent || 'system',
              text: step.text || '',
              timestamp: new Date().toISOString(),
              agentName: step.agent || 'system',
              isComplete: false,
            };
            setMessages((prev) => [...prev, msg]);
          } else if (step.type === 'complete') {
            setIsComplete(true);
            setIsStreaming(false);
          } else if (step.type === 'error') {
            setError(step.text || 'Agent pipeline error (simulated).');
            setIsStreaming(false);
          }
        }, cumulative);
        timeoutsRef.current.push(timeoutId);
      });
    },
    [],
  );

  const startScenario = useCallback(
    (scenarioId) => {
      // Close any existing stream
      closeSource();

      setIsStreaming(true);
      setIsComplete(false);
      setError(null);
      setCurrentScenario(scenarioId);
      setMessages([
        {
          id: `${Date.now()}-${Math.random()}`,
          type: 'system',
          text: `Initialising agent pipeline for scenario: ${scenarioId}...`,
          timestamp: new Date().toISOString(),
          agentName: 'system',
          isComplete: false,
        },
      ]);

      if (isOfflineMode) {
        simulateStream(scenarioId);
        return;
      }

      const es = new EventSource(`/api/run-scenario?scenario=${encodeURIComponent(scenarioId)}`);
      sourceRef.current = es;

      es.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const { type, agent, text } = payload;

          if (type === 'agent_message') {
            const msg = {
              id: `${Date.now()}-${Math.random()}`,
              type: agent || 'system',
              text: text || '',
              timestamp: new Date().toISOString(),
              agentName: agent || 'system',
              isComplete: false,
            };
            setMessages((prev) => [...prev, msg]);
          } else if (type === 'complete') {
            setIsComplete(true);
            setIsStreaming(false);
            closeSource();
          } else if (type === 'error') {
            setError(text || 'Agent pipeline reported an error.');
            setIsStreaming(false);
            closeSource();
          }
        } catch (e) {
          setError('Malformed event from agent pipeline.');
          setIsStreaming(false);
          closeSource();
        }
      };

      es.onerror = () => {
        setError('Connection to agent pipeline lost. Check backend.');
        setIsStreaming(false);
        closeSource();
      };
    },
    [closeSource],
  );

  const clearMessages = useCallback(() => {
    closeSource();
    timeoutsRef.current.forEach((id) => clearTimeout(id));
    timeoutsRef.current = [];
    setMessages([]);
    setIsStreaming(false);
    setIsComplete(false);
    setError(null);
    setCurrentScenario(null);
  }, [closeSource]);

  return {
    messages,
    isStreaming,
    isComplete,
    error,
    currentScenario,
    startScenario,
    clearMessages,
    getAgentEmoji,
  };
}

