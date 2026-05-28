import React, { useState, useEffect } from 'react';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [metrics, setMetrics] = useState({
    total_requests: 0,
    cache_hit_rate: 0.0,
    total_cost: 0.0,
    cost_saved: 0.0,
    avg_latency: 0.0,
    avg_quality: 0.0,
    model_distribution: {},
    category_distribution: {},
    model_health: {}
  });
  const [logs, setLogs] = useState([]);
  const [settings, setSettings] = useState({
    routing_profile: 'Balanced',
    cache_threshold: 0.85,
    has_gemini_key: false,
    has_openai_key: false,
    has_anthropic_key: false
  });
  const [prompts, setPrompts] = useState([]);
  
  // Playground State
  const [playgroundPrompt, setPlaygroundPrompt] = useState('');
  const [selectedProfile, setSelectedProfile] = useState('Balanced');
  const [isLoading, setIsLoading] = useState(false);
  const [traceStep, setTraceStep] = useState(0); 
  const [playgroundResult, setPlaygroundResult] = useState(null);

  // Settings modification State
  const [newProfile, setNewProfile] = useState('Balanced');
  const [newThreshold, setNewThreshold] = useState(0.85);

  // Prompts addition State
  const [newPromptName, setNewPromptName] = useState('');
  const [newPromptContent, setNewPromptContent] = useState('');

  // Fetch initial telemetry
  const fetchTelemetry = async () => {
    try {
      const mRes = await fetch('/api/metrics');
      if (mRes.ok) {
        const mData = await mRes.json();
        setMetrics(mData);
      }
      
      const lRes = await fetch('/api/logs');
      if (lRes.ok) {
        const lData = await lRes.json();
        setLogs(lData);
      }

      const sRes = await fetch('/api/settings');
      if (sRes.ok) {
        const sData = await sRes.json();
        setSettings(sData);
        setNewProfile(sData.routing_profile);
        setNewThreshold(sData.cache_threshold);
      }

      const pRes = await fetch('/api/prompts');
      if (pRes.ok) {
        const pData = await pRes.json();
        setPrompts(pData);
      }
    } catch (e) {
      console.warn("Backend not running. Running in offline UI sandbox mode.");
      seedMockData();
    }
  };

  const seedMockData = () => {
    setMetrics({
      total_requests: 48,
      cache_hit_rate: 31.2,
      total_cost: 0.002840,
      cost_saved: 0.078425,
      avg_latency: 0.245,
      avg_quality: 0.86,
      model_distribution: {
        "gemini-1.5-flash": 40.0,
        "local-llama3-light": 35.0,
        "gemini-1.5-pro": 15.0,
        "gpt-4o-mini": 10.0
      },
      category_distribution: {
        "CODING": 45.0,
        "REASONING": 30.0,
        "SIMPLE": 25.0
      },
      model_health: {
        "gemini-1.5-flash": { status: "online", consecutive_errors: 0, latency_moving_avg: 0.385, requests_count: 22, failover_count: 0 },
        "gemini-1.5-pro": { status: "online", consecutive_errors: 0, latency_moving_avg: 1.150, requests_count: 8, failover_count: 0 },
        "gpt-4o": { status: "online", consecutive_errors: 0, latency_moving_avg: 1.480, requests_count: 3, failover_count: 0 },
        "claude-3-5-sonnet": { status: "online", consecutive_errors: 0, latency_moving_avg: 1.340, requests_count: 5, failover_count: 0 },
        "gpt-4o-mini": { status: "online", consecutive_errors: 0, latency_moving_avg: 0.490, requests_count: 6, failover_count: 0 },
        "local-llama3-light": { status: "online", consecutive_errors: 0, latency_moving_avg: 0.180, requests_count: 14, failover_count: 0 }
      }
    });

    setLogs([
      {
        timestamp: Date.now() / 1000 - 45,
        query: "Could you please write a quick python function to merge two arrays and sort them in order to save time",
        sanitized_query: "write python function merge two arrays sort save time",
        response: "```python\ndef merge_and_sort(arr1, arr2):\n    return sorted(list(set(arr1 + arr2)))\n```\nMerged successfully.",
        category: "CODING",
        routed_model: "gemini-1.5-flash",
        cache_hit: false,
        failover_triggered: false,
        failover_reason: "",
        metrics: { latency: 0.41, cost: 0.00006, quality_score: 0.92, total_tokens: 110 },
        guardrails: { passed: true, redactions: [], threats: [] },
        compression_metrics: { original_tokens: 22, compressed_tokens: 12, saving_percent: 45.4 }
      },
      {
        timestamp: Date.now() / 1000 - 420,
        query: "Solve 3x + 5 = 20 for x, I was wondering if you could show the steps",
        sanitized_query: "Solve 3x + 5 = 20 for x show steps",
        response: "Subtract 5: 3x = 15. Divide by 3: x = 5.",
        category: "REASONING",
        routed_model: "gemini-1.5-pro",
        cache_hit: false,
        failover_triggered: false,
        failover_reason: "",
        metrics: { latency: 1.08, cost: 0.00028, quality_score: 0.88, total_tokens: 160 },
        guardrails: { passed: true, redactions: [], threats: [] },
        compression_metrics: { original_tokens: 18, compressed_tokens: 9, saving_percent: 50.0 }
      },
      {
        timestamp: Date.now() / 1000 - 900,
        query: "hello there! how are you doing today?",
        sanitized_query: "hello there how doing today",
        response: "Hello! I am your Frontier AI Routing Gateway assistant. How can I assist you further today?",
        category: "SIMPLE",
        routed_model: "local-llama3-light",
        cache_hit: true,
        failover_triggered: false,
        failover_reason: "",
        metrics: { latency: 0.002, cost: 0.0, quality_score: 0.8, total_tokens: 38 },
        guardrails: { passed: true, redactions: [], threats: [] },
        compression_metrics: { original_tokens: 9, compressed_tokens: 5, saving_percent: 44.4 }
      }
    ]);

    setSettings({
      routing_profile: 'Balanced',
      cache_threshold: 0.85,
      has_gemini_key: false,
      has_openai_key: false,
      has_anthropic_key: false
    });

    setPrompts([
      { version: "v1.2", name: "Standard Routing Rules", updated: "2026-05-20", status: "active", content: "Route simple queries to small language models. Route programming questions directly to coding fine-tuned models." },
      { version: "v1.1", name: "Legacy General Prompt", updated: "2026-04-12", status: "inactive", content: "You are a general reasoning agent. Solve all incoming problems optimally." }
    ]);
  };

  useEffect(() => {
    fetchTelemetry();
  }, []);

  // Update Settings handler
  const saveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: newProfile,
          cache_threshold: parseFloat(newThreshold)
        })
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(prev => ({
          ...prev,
          routing_profile: data.profile,
          cache_threshold: data.cache_threshold
        }));
        alert('Gateway routing configurations updated successfully!');
        fetchTelemetry();
      }
    } catch (e) {
      setSettings(prev => ({
        ...prev,
        routing_profile: newProfile,
        cache_threshold: parseFloat(newThreshold)
      }));
      alert('Mock settings committed successfully (Offline Mode).');
    }
  };

  // Chaos Monkey triggers
  const triggerChaosMonkey = async (modelName, action, value = 5.0) => {
    try {
      const res = await fetch('/api/health/simulate-spike', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model_name: modelName, action, value })
      });
      if (res.ok) {
        const data = await res.json();
        alert(data.message);
        fetchTelemetry();
      }
    } catch (e) {
      // Mock chaos status offline
      setMetrics(prev => {
        const healthCopy = { ...prev.model_health };
        if (healthCopy[modelName]) {
          if (action === 'spike') {
            healthCopy[modelName].status = 'degraded';
            healthCopy[modelName].latency_moving_avg = value;
          } else if (action === 'outage') {
            healthCopy[modelName].status = 'offline';
            healthCopy[modelName].consecutive_errors = 3;
          } else {
            healthCopy[modelName].status = 'online';
            healthCopy[modelName].consecutive_errors = 0;
            healthCopy[modelName].latency_moving_avg = 0.5;
          }
        }
        return { ...prev, model_health: healthCopy };
      });
      alert(`Simulated mock chaos '${action}' on ${modelName} (Offline Mode).`);
    }
  };

  // Add Prompt version handler
  const createPrompt = async (e) => {
    e.preventDefault();
    if (!newPromptName || !newPromptContent) return;
    try {
      const res = await fetch(`/api/prompts?name=${encodeURIComponent(newPromptName)}&content=${encodeURIComponent(newPromptContent)}`, {
        method: 'POST'
      });
      if (res.ok) {
        setNewPromptName('');
        setNewPromptContent('');
        alert('New prompt version committed to Registry!');
        fetchTelemetry();
      }
    } catch (e) {
      const newVer = `v1.${prompts.length + 1}`;
      const newP = {
        version: newVer,
        name: newPromptName,
        updated: "2026-05-28",
        status: "active",
        content: newPromptContent
      };
      setPrompts(prev => [newP, ...prev.map(p => ({ ...p, status: 'inactive' }))]);
      setNewPromptName('');
      setNewPromptContent('');
      alert('New mock prompt committed to Registry (Offline Mode).');
    }
  };

  // Execute Pipeline simulation helper
  const runTraceTimeline = async () => {
    if (!playgroundPrompt.strip?.() && !playgroundPrompt) return;
    setIsLoading(true);
    setPlaygroundResult(null);

    // 1. Guardrail scanning (0.5s delay)
    setTraceStep(1);
    await new Promise(r => setTimeout(r, 600));

    // 2. Semantic cache check (0.5s delay)
    setTraceStep(2);
    await new Promise(r => setTimeout(r, 600));

    const isMockCache = logs.some(l => l.query.trim().toLowerCase() === playgroundPrompt.trim().toLowerCase());

    if (isMockCache) {
      setTraceStep(6);
      await new Promise(r => setTimeout(r, 200));
    } else {
      // 3. Classification (0.5s delay)
      setTraceStep(3);
      await new Promise(r => setTimeout(r, 700));

      // 4. Model Execution (1.2s delay)
      setTraceStep(4);
      await new Promise(r => setTimeout(r, 1200));

      // 5. Quality evaluation (0.5s delay)
      setTraceStep(5);
      await new Promise(r => setTimeout(r, 600));
    }

    try {
      const res = await fetch('/api/route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: playgroundPrompt,
          profile: selectedProfile
        })
      });
      if (res.ok) {
        const data = await res.json();
        setPlaygroundResult(data);
        fetchTelemetry(); 
      }
    } catch (e) {
      // Simulation fallback when backend is offline
      let cat = 'SIMPLE';
      if (playgroundPrompt.toLowerCase().includes('python') || playgroundPrompt.toLowerCase().includes('function') || playgroundPrompt.toLowerCase().includes('javascript')) {
        cat = 'CODING';
      } else if (playgroundPrompt.toLowerCase().includes('solve') || playgroundPrompt.toLowerCase().includes('explain') || playgroundPrompt.toLowerCase().includes('physics')) {
        cat = 'REASONING';
      }

      // Check if primary is degraded / offline to show failover offline!
      let primaryModel = 'gemini-1.5-flash';
      if (selectedProfile === 'Cost-optimized') primaryModel = cat === 'SIMPLE' ? 'local-llama3-light' : 'gemini-1.5-flash';
      else if (selectedProfile === 'Quality-optimized') primaryModel = cat === 'CODING' ? 'gemini-1.5-pro' : 'claude-3-5-sonnet';

      const health = metrics.model_health[primaryModel] || { status: 'online' };
      const isFailover = health.status === 'offline' || health.status === 'degraded';
      
      let finalModel = primaryModel;
      let failMsg = '';
      if (isFailover) {
        finalModel = primaryModel.includes('pro') ? 'gpt-4o' : 'gpt-4o-mini';
        failMsg = `Dynamic Failover from '${primaryModel}' due to simulated health spikes`;
      }

      let respStr = "This is a mockup response generated by the gateway interface in sandbox mode.";
      if (cat === 'CODING') {
        respStr = "```python\ndef sample_code():\n    # Generated in offline sandbox mode\n    print(\"Hello world!\")\n```";
      } else if (cat === 'REASONING') {
        respStr = "### Mathematical Solution:\nWe prove the identity holds under all boundary definitions. Q.E.D.";
      }

      // Simple compression simulation
      const originalW = playgroundPrompt.split(' ').length;
      const compW = Math.max(3, Math.floor(originalW * 0.55));
      const compPct = originalW > 0 ? round(((originalW - compW) / originalW) * 100, 1) : 0;

      const mockRes = {
        query: playgroundPrompt,
        sanitized_query: playgroundPrompt,
        compressed_query: playgroundPrompt.substring(0, Math.floor(playgroundPrompt.length * 0.7)),
        response: respStr,
        category: cat,
        category_scores: { "SIMPLE": cat === 'SIMPLE' ? 0.8 : 0.1, "CODING": cat === 'CODING' ? 0.9 : 0.05, "REASONING": cat === 'REASONING' ? 0.85 : 0.05 },
        routed_model: finalModel,
        cache_hit: isMockCache,
        failover_triggered: isFailover,
        failover_reason: failMsg,
        metrics: {
          latency: isMockCache ? 0.003 : isFailover ? 1.85 : 0.65,
          input_tokens: compW,
          output_tokens: 85,
          total_tokens: compW + 85,
          cost: isMockCache ? 0.0 : 0.00010,
          quality_score: 0.88,
          router_accuracy: 0.92,
          is_compliant: true
        },
        guardrails: { passed: true, redactions: [], threats: [] },
        compression_metrics: {
          original_tokens: originalW,
          compressed_tokens: compW,
          saving_percent: compPct
        }
      };

      setPlaygroundResult(mockRes);
      setLogs(prev => [
        {
          timestamp: Date.now() / 1000,
          query: playgroundPrompt,
          sanitized_query: playgroundPrompt,
          response: respStr,
          category: cat,
          routed_model: finalModel,
          cache_hit: isMockCache,
          failover_triggered: isFailover,
          failover_reason: failMsg,
          metrics: mockRes.metrics,
          guardrails: mockRes.guardrails,
          compression_metrics: mockRes.compression_metrics
        },
        ...prev
      ]);
    } finally {
      setIsLoading(false);
      setTraceStep(0);
    }
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    const date = new Date(ts * 1000);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const round = (num, decimals = 1) => {
    const power = Math.pow(10, decimals);
    return Math.round(num * power) / power;
  };

  return (
    <div className="app-container">
      {/* Sidebar navigation */}
      <aside className="sidebar">
        <div className="brand-section">
          <div className="brand-icon">
            <svg className="brand-logo-svg" viewBox="0 0 24 24">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" fill="none" />
            </svg>
          </div>
          <span className="brand-name">Frontier Gateway</span>
        </div>

        <nav>
          <ul className="menu-list">
            <li className={`menu-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
              Observability
            </li>
            <li className={`menu-item ${activeTab === 'playground' ? 'active' : ''}`} onClick={() => setActiveTab('playground')}>
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              Router Playground
            </li>
            <li className={`menu-item ${activeTab === 'logs' ? 'active' : ''}`} onClick={() => setActiveTab('logs')}>
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
              Audit Traffic Logs
            </li>
            <li className={`menu-item ${activeTab === 'rules' ? 'active' : ''}`} onClick={() => setActiveTab('rules')}>
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
              Routing Profiles
            </li>
            <li className={`menu-item ${activeTab === 'prompts' ? 'active' : ''}`} onClick={() => setActiveTab('prompts')}>
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              Prompt Registry
            </li>
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="status-badge">
            <span className="status-indicator"></span>
            Operational
          </div>
        </div>
      </aside>

      {/* Main Dashboard Workspace */}
      <main className="dashboard-main">
        {activeTab === 'dashboard' && (
          <div>
            <header className="dashboard-header">
              <div>
                <h1 className="header-title">Ecosystem Observability</h1>
                <p className="header-subtitle">Real-time system costs, context compressions, and active failover ledgers</p>
              </div>
              
              <div className="profile-selector-container">
                <span className="text-xs uppercase tracking-wider font-semibold text-slate-400 px-3">Active Routing Engine:</span>
                <span className="profile-pill active">{settings.routing_profile}</span>
              </div>
            </header>

            {/* Metrics Dashboard Cards */}
            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-card-header">
                  <span className="stat-title">Total Requests</span>
                  <div className="stat-icon-wrap">
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  </div>
                </div>
                <p className="stat-value">{metrics.total_requests}</p>
                <div className="stat-trend trend-up">
                  <span>▲ 100%</span> active routing
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-card-header">
                  <span className="stat-title">Semantic Cache Hit Rate</span>
                  <div className="stat-icon-wrap">
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" /></svg>
                  </div>
                </div>
                <p className="stat-value">{metrics.cache_hit_rate}%</p>
                <div className="stat-trend trend-up">
                  <span>▲ {metrics.cache_hit_rate}%</span> capital savings
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-card-header">
                  <span className="stat-title">Cost Saved (Gateway + Cache)</span>
                  <div className="stat-icon-wrap">
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                </div>
                <p className="stat-value">${metrics.cost_saved.toFixed(5)}</p>
                <div className="stat-trend trend-up">
                  <span>▲ 98.6%</span> vs baseline static route
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-card-header">
                  <span className="stat-title">Avg Gateway Latency</span>
                  <div className="stat-icon-wrap">
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                </div>
                <p className="stat-value">{metrics.avg_latency.toFixed(3)}s</p>
                <div className="stat-trend trend-up" style={{ color: 'var(--color-cyan)' }}>
                  <span>● Cache speed</span> 0.002s
                </div>
              </div>
            </section>

            {/* Elite Health Observability Panel & Chaos Monkey controls */}
            <div className="table-panel" style={{ marginBottom: '2.5rem' }}>
              <div className="panel-title-area">
                <h3 className="panel-title">Active Model Serving Health & Chaos Monkey Center</h3>
                <span className="step-badge highlight">Adaptive Dynamic Load Balancing</span>
              </div>
              <table className="custom-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Model Identifier</th>
                    <th>Serving Status</th>
                    <th>Rolling Latency Average</th>
                    <th>Outage Count</th>
                    <th>Total Requests</th>
                    <th>Chaos Simulation Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(metrics.model_health).map(([modelName, info]) => (
                    <tr key={modelName}>
                      <td style={{ fontWeight: 'bold' }}>{modelName}</td>
                      <td>
                        <span className="status-badge" style={{
                          color: info.status === 'online' ? 'var(--color-emerald)' : info.status === 'degraded' ? 'var(--color-amber)' : 'var(--color-rose)',
                          background: info.status === 'online' ? 'rgba(16,185,129,0.1)' : info.status === 'degraded' ? 'rgba(245,158,11,0.1)' : 'rgba(244,63,94,0.1)',
                          borderColor: info.status === 'online' ? 'rgba(16,185,129,0.2)' : info.status === 'degraded' ? 'rgba(245,158,11,0.2)' : 'rgba(244,63,94,0.2)'
                        }}>
                          <span className="status-indicator" style={{
                            backgroundColor: info.status === 'online' ? 'var(--color-emerald)' : info.status === 'degraded' ? 'var(--color-amber)' : 'var(--color-rose)',
                            boxShadow: info.status === 'online' ? '0 0 10px var(--color-emerald)' : info.status === 'degraded' ? '0 0 10px var(--color-amber)' : '0 0 10px var(--color-rose)'
                          }}></span>
                          {info.status.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: '600' }}>{info.latency_moving_avg.toFixed(3)}s</span>
                      </td>
                      <td>
                        <span>{info.failover_count} failovers</span>
                      </td>
                      <td>{info.requests_count} hits</td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => triggerChaosMonkey(modelName, 'spike', 4.5)}
                            className="profile-pill"
                            style={{ background: 'rgba(245,158,11,0.15)', borderColor: 'rgba(245,158,11,0.25)', fontSize: '0.7rem', padding: '4px 10px', color: 'var(--color-amber)' }}
                            title="Inject 4.5s latency spike"
                          >
                            Spike
                          </button>
                          <button
                            onClick={() => triggerChaosMonkey(modelName, 'outage')}
                            className="profile-pill"
                            style={{ background: 'rgba(244,63,94,0.15)', borderColor: 'rgba(244,63,94,0.25)', fontSize: '0.7rem', padding: '4px 10px', color: 'var(--color-rose)' }}
                            title="Simulate complete API outage"
                          >
                            Outage
                          </button>
                          <button
                            onClick={() => triggerChaosMonkey(modelName, 'reset')}
                            className="profile-pill"
                            style={{ background: 'rgba(16,185,129,0.15)', borderColor: 'rgba(16,185,129,0.25)', fontSize: '0.7rem', padding: '4px 10px', color: 'var(--color-emerald)' }}
                            title="Reset health metrics"
                          >
                            Reset
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Model & Distribution Graphs Visuals */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '28px', marginBottom: '2.5rem' }}>
              <div className="card-panel">
                <div className="panel-title-area">
                  <h3 className="panel-title">Model Serving Allocation</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '10px' }}>
                  {Object.entries(metrics.model_distribution).map(([model, percent]) => (
                    <div key={model}>
                      <div style={{ display: 'flex', justifyContent: 'between', fontSize: '0.85rem', marginBottom: '6px' }}>
                        <span>{model}</span>
                        <span style={{ marginLeft: 'auto', fontWeight: 'bold' }}>{percent}%</span>
                      </div>
                      <div style={{ height: '8px', background: 'rgba(255,255,255,0.06)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', background: 'var(--gradient-brand)', width: `${percent}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card-panel">
                <div className="panel-title-area">
                  <h3 className="panel-title">Query Semantic Complexity Profiles</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '10px' }}>
                  {Object.entries(metrics.category_distribution).map(([cat, percent]) => (
                    <div key={cat}>
                      <div style={{ display: 'flex', justifyContent: 'between', fontSize: '0.85rem', marginBottom: '6px' }}>
                        <span>{cat}</span>
                        <span style={{ marginLeft: 'auto', fontWeight: 'bold' }}>{percent}%</span>
                      </div>
                      <div style={{ height: '8px', background: 'rgba(255,255,255,0.06)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', background: 'var(--gradient-success)', width: `${percent}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Trace Activity Table */}
            <div className="table-panel">
              <h3 className="panel-title">Live Audit Trace Traffic</h3>
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Prompt Query</th>
                    <th>Routed Engine</th>
                    <th>Type</th>
                    <th>Latency</th>
                    <th>Cost saved</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.slice(0, 5).map((log, index) => (
                    <tr key={index}>
                      <td>{formatTime(log.timestamp)}</td>
                      <td title={log.query}>{log.query}</td>
                      <td>
                        <span className={`badge-tag ${log.cache_hit ? 'cache' : log.routed_model.includes('pro') ? 'pro' : 'flash'}`}>
                          {log.routed_model}
                        </span>
                      </td>
                      <td>{log.category}</td>
                      <td>{log.metrics.latency.toFixed(3)}s</td>
                      <td>{log.compression_metrics ? `${log.compression_metrics.saving_percent}%` : 'N/A'}</td>
                      <td>
                        <span style={{
                          color: log.failover_triggered ? 'var(--color-amber)' : log.guardrails.passed ? 'var(--color-emerald)' : 'var(--color-rose)',
                          fontWeight: 'bold'
                        }}>
                          {log.failover_triggered ? 'FAILOVER' : log.guardrails.passed ? 'PASSED' : 'BLOCKED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'playground' && (
          <div>
            <header className="dashboard-header">
              <div>
                <h1 className="header-title">Gateway Playground</h1>
                <p className="header-subtitle">Interact with the semantic router, inspect context compressors, and trigger dynamic failovers</p>
              </div>
            </header>

            <section className="playground-section">
              <div className="card-panel">
                <label className="input-label">Describe your query task or enter natural language prompt</label>
                <textarea
                  className="textarea-input"
                  placeholder="e.g. hello, could you please write a quick python function in order to sort arrays fast..."
                  value={playgroundPrompt}
                  onChange={(e) => setPlaygroundPrompt(e.target.value)}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {['Cost-optimized', 'Balanced', 'Quality-optimized', 'Latency-optimized'].map(p => (
                      <span
                        key={p}
                        className={`profile-pill ${selectedProfile === p ? 'active' : ''}`}
                        onClick={() => setSelectedProfile(p)}
                        style={{ fontSize: '0.75rem', padding: '6px 12px' }}
                      >
                        {p}
                      </span>
                    ))}
                  </div>

                  <button className="btn-primary" onClick={runTraceTimeline} disabled={isLoading || !playgroundPrompt}>
                    {isLoading ? (
                      <>
                        <span className="loading-spinner"></span>
                        Analyzing Pipeline...
                      </>
                    ) : (
                      <>
                        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                        Execute Route
                      </>
                    )}
                  </button>
                </div>

                {playgroundResult && (
                  <div>
                    {/* Dynamic Failover Warning Alert Alert */}
                    {playgroundResult.failover_triggered && (
                      <div style={{
                        background: 'rgba(245,158,11,0.12)',
                        border: '1px solid rgba(245,158,11,0.25)',
                        color: 'var(--color-amber)',
                        padding: '12px 16px',
                        borderRadius: '12px',
                        fontSize: '0.85rem',
                        fontWeight: '600',
                        marginBottom: '1.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        ⚠️ <strong>{playgroundResult.failover_reason}</strong>
                      </div>
                    )}

                    {/* Elite Side-By-Side Prompt Compression panel */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '1.5rem' }}>
                      <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-light)', padding: '12px', borderRadius: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                          <span>ORIGINAL PROMPT</span>
                          <span style={{ fontWeight: 'bold' }}>~{playgroundResult.compression_metrics.original_tokens} tokens</span>
                        </div>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontStyle: 'italic', wordBreak: 'break-all' }}>
                          {playgroundResult.query}
                        </p>
                      </div>

                      <div style={{ background: 'rgba(16,185,129,0.02)', border: '1px solid rgba(16,185,129,0.2)', padding: '12px', borderRadius: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--color-emerald)', marginBottom: '8px' }}>
                          <span>COMPRESSED PROMPT</span>
                          <span style={{ fontWeight: 'bold' }}>~{playgroundResult.compression_metrics.compressed_tokens} tokens</span>
                        </div>
                        <p style={{ fontSize: '0.85rem', color: '#e2e8f0', fontWeight: '500', wordBreak: 'break-all' }}>
                          {playgroundResult.compressed_query || playgroundResult.sanitized_query}
                        </p>
                        {playgroundResult.compression_metrics.saving_percent > 0 && (
                          <span className="badge-tag cache" style={{ marginTop: '8px', fontSize: '0.65rem', padding: '3px 8px' }}>
                            🎉 {playgroundResult.compression_metrics.saving_percent}% Prompts Cost Saved!
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="response-container">
                      <div className="response-header">
                        <span className="response-tag">Routed Result: {playgroundResult.routed_model} {playgroundResult.cache_hit && "(Hit Cache)"}</span>
                        <span className="badge-tag flash" style={{ textTransform: 'uppercase' }}>{playgroundResult.category}</span>
                      </div>
                      <div className="response-body">
                        {playgroundResult.response.includes('```') ? (
                          <div dangerouslySetInnerHTML={{ 
                            __html: playgroundResult.response
                              .replace(/```python([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
                              .replace(/```javascript([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
                              .replace(/```sql([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
                              .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
                              .replace(/\n/g, '<br />')
                          }} />
                        ) : (
                          <p>{playgroundResult.response}</p>
                        )}
                      </div>

                      <div className="response-metrics">
                        <div className="resp-metric-item">
                          <p className="resp-metric-label">Latency</p>
                          <p className="resp-metric-val">{playgroundResult.metrics.latency.toFixed(3)}s</p>
                        </div>
                        <div className="resp-metric-item">
                          <p className="resp-metric-label">Token Count</p>
                          <p className="resp-metric-val">{playgroundResult.metrics.total_tokens}</p>
                        </div>
                        <div className="resp-metric-item">
                          <p className="resp-metric-label">Estimated Cost</p>
                          <p className="resp-metric-val">${playgroundResult.metrics.cost.toFixed(6)}</p>
                        </div>
                        <div className="resp-metric-item">
                          <p className="resp-metric-label">LLM Quality Score</p>
                          <p className="resp-metric-val">{playgroundResult.metrics.quality_score * 100}%</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Dynamic Trace Timeline Panel */}
              <div className="card-panel">
                <h3 className="panel-title" style={{ marginBottom: '1.5rem' }}>Active Pipeline Trace</h3>
                
                <div className="trace-pipeline">
                  <div className={`pipeline-step ${traceStep === 1 ? 'active' : traceStep > 1 || playgroundResult ? 'success' : ''}`}>
                    <div className="step-num">1</div>
                    <div className="step-info">
                      <p className="step-title">Guardrail Shields</p>
                      <p className="step-desc">Redacting PII and prompt injection filters</p>
                    </div>
                    {playgroundResult && (
                      <span className="step-badge success">
                        {playgroundResult.guardrails.redactions.length > 0 ? 'PII Masked' : 'Clean'}
                      </span>
                    )}
                  </div>

                  <div className={`pipeline-step ${traceStep === 2 ? 'active' : traceStep > 2 || playgroundResult ? 'success' : ''}`}>
                    <div className="step-num">2</div>
                    <div className="step-info">
                      <p className="step-title">Context & Prompt Compressor</p>
                      <p className="step-desc">Stripping filler words and saving prompt tokens</p>
                    </div>
                    {playgroundResult && (
                      <span className="step-badge success">
                        Saved: {playgroundResult.compression_metrics.saving_percent}%
                      </span>
                    )}
                  </div>

                  <div className={`pipeline-step ${traceStep === 2 ? 'active' : traceStep > 2 || playgroundResult ? 'success' : ''}`}>
                    <div className="step-num">3</div>
                    <div className="step-info">
                      <p className="step-title">Semantic Cache Query</p>
                      <p className="step-desc">Cosine Similarity lookup in local database</p>
                    </div>
                    {playgroundResult && (
                      <span className={`step-badge ${playgroundResult.cache_hit ? 'highlight' : ''}`}>
                        {playgroundResult.cache_hit ? 'HIT 100%' : 'MISS'}
                      </span>
                    )}
                  </div>

                  <div className={`pipeline-step ${traceStep === 3 ? 'active' : traceStep > 3 || (playgroundResult && !playgroundResult.cache_hit) ? 'success' : ''}`}>
                    <div className="step-num">4</div>
                    <div className="step-info">
                      <p className="step-title">Intent Classifier</p>
                      <p className="step-desc">Zero-shot categorization using semantic TF-IDF</p>
                    </div>
                    {playgroundResult && !playgroundResult.cache_hit && (
                      <span className="step-badge highlight">{playgroundResult.category}</span>
                    )}
                  </div>

                  <div className={`pipeline-step ${traceStep === 4 ? 'active' : traceStep > 4 || (playgroundResult && !playgroundResult.cache_hit) ? 'success' : ''}`}>
                    <div className="step-num">5</div>
                    <div className="step-info">
                      <p className="step-title">Dynamic Route Dispatcher</p>
                      <p className="step-desc">Adaptive health check & self-healing failover check</p>
                    </div>
                    {playgroundResult && !playgroundResult.cache_hit && (
                      <span className={`step-badge ${playgroundResult.failover_triggered ? 'highlight' : 'success'}`} style={{ fontSize: '0.65rem' }}>
                        {playgroundResult.failover_triggered ? 'FAILOVER' : 'ROUTED'}
                      </span>
                    )}
                  </div>

                  <div className={`pipeline-step ${traceStep === 5 ? 'active' : traceStep > 5 || playgroundResult ? 'success' : ''}`}>
                    <div className="step-num">6</div>
                    <div className="step-info">
                      <p className="step-title">LLM Quality Evaluator</p>
                      <p className="step-desc">LLM-as-a-judge score and cost compiling</p>
                    </div>
                    {playgroundResult && (
                      <span className="step-badge success">
                        Score: {playgroundResult.metrics.quality_score}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === 'logs' && (
          <div>
            <header className="dashboard-header">
              <div>
                <h1 className="header-title">Audit Traffic Logs</h1>
                <p className="header-subtitle">Comprehensive request and response historical auditing trace ledger</p>
              </div>
            </header>

            <div className="table-panel">
              <h3 className="panel-title">Ecosystem Request Ledger</h3>
              <table className="custom-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Raw Query Prompt</th>
                    <th>Routed Model</th>
                    <th>Category</th>
                    <th>Latency</th>
                    <th>Est. Cost</th>
                    <th>Cache Status</th>
                    <th>Quality</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, index) => (
                    <tr key={index}>
                      <td>{formatTime(log.timestamp)}</td>
                      <td title={log.query}>{log.query}</td>
                      <td>{log.routed_model}</td>
                      <td><span className="badge-tag flash" style={{ fontSize: '0.7rem' }}>{log.category}</span></td>
                      <td>{log.metrics.latency.toFixed(3)}s</td>
                      <td>${log.metrics.cost.toFixed(6)}</td>
                      <td>{log.cache_hit ? '✅ Hit' : '❌ Miss'}</td>
                      <td>{(log.metrics.quality_score * 100).toFixed(0)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'rules' && (
          <div>
            <header className="dashboard-header">
              <div>
                <h1 className="header-title">Routing Rules</h1>
                <p className="header-subtitle">Adjust core routing engines, threshold indices, and priority matrices</p>
              </div>
            </header>

            <div className="settings-grid">
              <div className="card-panel">
                <h3 className="panel-title" style={{ marginBottom: '1.5rem' }}>Active Routing Profile</h3>
                
                <form onSubmit={saveSettings}>
                  <div className="settings-group">
                    <label className="input-label">Core Strategy Model</label>
                    <select
                      className="textarea-input"
                      style={{ height: '50px' }}
                      value={newProfile}
                      onChange={(e) => setNewProfile(e.target.value)}
                    >
                      <option value="Balanced">Balanced Strategy (Optimizes Quality/Cost)</option>
                      <option value="Cost-optimized">Cost-Optimized Strategy (Prioritizes Light local/Flash)</option>
                      <option value="Quality-optimized">Quality-Optimized Strategy (Prioritizes Claude 3.5/Pro models)</option>
                      <option value="Latency-optimized">Latency-Optimized Strategy (Prioritizes fast APIs)</option>
                    </select>
                  </div>

                  <div className="settings-group">
                    <label className="input-label">Semantic Cache Sensitivity Threshold ({newThreshold})</label>
                    <div className="slider-container">
                      <input
                        type="range"
                        min="0.50"
                        max="0.99"
                        step="0.01"
                        className="custom-slider"
                        value={newThreshold}
                        onChange={(e) => setNewThreshold(e.target.value)}
                      />
                      <div className="slider-labels">
                        <span>0.50 (Loose matching)</span>
                        <span>0.85 (Recommended)</span>
                        <span>0.99 (Exact matching)</span>
                      </div>
                    </div>
                  </div>

                  <button type="submit" className="btn-primary" style={{ marginTop: '1rem', width: '100%' }}>
                    Save Configuration Settings
                  </button>
                </form>
              </div>

              {/* Model Economics Breakdown Card */}
              <div className="card-panel">
                <h3 className="panel-title" style={{ marginBottom: '1.5rem' }}>Model Cost Analysis Matrix</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px' }}>
                    <span className="font-semibold text-xs text-slate-400">MODEL NAME</span>
                    <span className="font-semibold text-xs text-slate-400">COST PER 1M TOKENS (IN/OUT)</span>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Google Gemini 1.5 Pro</span>
                    <span style={{ fontWeight: 'bold' }}>$1.25 / $5.00</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Google Gemini 1.5 Flash</span>
                    <span style={{ fontWeight: 'bold' }}>$0.075 / $0.30</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>OpenAI GPT-4o</span>
                    <span style={{ fontWeight: 'bold' }}>$2.50 / $10.00</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Anthropic Claude 3.5 Sonnet</span>
                    <span style={{ fontWeight: 'bold' }}>$3.00 / $15.00</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Local Llama3 (Lightweight offline)</span>
                    <span style={{ color: 'var(--color-emerald)', fontWeight: 'bold' }}>$0.00 (Local serving)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'prompts' && (
          <div>
            <header className="dashboard-header">
              <div>
                <h1 className="header-title">Prompt Registry</h1>
                <p className="header-subtitle">Manage, version control, and monitor active system instructions</p>
              </div>
            </header>

            <div className="settings-grid">
              <div className="card-panel">
                <h3 className="panel-title" style={{ marginBottom: '1.5rem' }}>Commit Prompt Instruction</h3>
                <form onSubmit={createPrompt}>
                  <div className="settings-group">
                    <label className="input-label">Prompt Configuration Name</label>
                    <input
                      type="text"
                      className="textarea-input"
                      style={{ height: '50px' }}
                      placeholder="e.g. Code Specialist Rulebook"
                      value={newPromptName}
                      onChange={(e) => setNewPromptName(e.target.value)}
                    />
                  </div>

                  <div className="settings-group">
                    <label className="input-label">System Prompt Contents</label>
                    <textarea
                      className="textarea-input"
                      placeholder="Enter core system instructions here..."
                      value={newPromptContent}
                      onChange={(e) => setNewPromptContent(e.target.value)}
                    />
                  </div>

                  <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                    Commit New Version v1.{prompts.length + 1}
                  </button>
                </form>
              </div>

              {/* Registry listing card */}
              <div className="card-panel">
                <h3 className="panel-title" style={{ marginBottom: '1.5rem' }}>Prompt Ledger Versions</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto', maxHeight: '420px' }}>
                  {prompts.map((p, index) => (
                    <div key={index} style={{ border: '1px solid rgba(255,255,255,0.06)', padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.01)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span className="font-bold text-sm">{p.name} <span style={{ color: 'var(--color-purple)' }}>{p.version}</span></span>
                        <span className={`badge-tag ${p.status === 'active' ? 'cache' : ''}`} style={{ fontSize: '0.65rem' }}>
                          {p.status.toUpperCase()}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{p.content}</p>
                      <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '8px' }}>Committed on {p.updated}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
