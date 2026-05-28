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
  const [traceStep, setTraceStep] = useState(0); // 0: Idle, 1: Sanitizing, 2: Caching, 3: Classifying, 4: Executing, 5: Evaluated, 6: Done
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
      console.warn("Backend not running or unreachable. Running in offline UI sandbox mode.");
      // Seed high-fidelity mockup data for offline sandbox mode so UI works perfectly
      seedMockData();
    }
  };

  const seedMockData = () => {
    setMetrics({
      total_requests: 38,
      cache_hit_rate: 28.9,
      total_cost: 0.003425,
      cost_saved: 0.057422,
      avg_latency: 0.284,
      avg_quality: 0.84,
      model_distribution: {
        "gemini-1.5-flash": 45.0,
        "local-llama3-light": 30.0,
        "gemini-1.5-pro": 20.0,
        "gpt-4o-mini (Cached)": 5.0
      },
      category_distribution: {
        "CODING": 50.0,
        "REASONING": 35.0,
        "SIMPLE": 15.0
      }
    });

    setLogs([
      {
        timestamp: Date.now() / 1000 - 120,
        query: "write a python function to merge two arrays and sort them",
        sanitized_query: "write a python function to merge two arrays and sort them",
        response: "```python\ndef merge_and_sort(arr1, arr2):\n    return sorted(list(set(arr1 + arr2)))\n```\nMerged successfully.",
        category: "CODING",
        routed_model: "gemini-1.5-flash",
        cache_hit: false,
        metrics: { latency: 0.45, cost: 0.00008, quality_score: 0.9, total_tokens: 185 },
        guardrails: { passed: true, redactions: [], threats: [] }
      },
      {
        timestamp: Date.now() / 1000 - 600,
        query: "solve 3x + 5 = 20 for x",
        sanitized_query: "solve 3x + 5 = 20 for x",
        response: "Subtract 5: 3x = 15. Divide by 3: x = 5.",
        category: "REASONING",
        routed_model: "gemini-1.5-pro",
        cache_hit: false,
        metrics: { latency: 1.12, cost: 0.00034, quality_score: 0.85, total_tokens: 220 },
        guardrails: { passed: true, redactions: [], threats: [] }
      },
      {
        timestamp: Date.now() / 1000 - 1800,
        query: "hello there! how are you doing?",
        sanitized_query: "hello there! how are you doing?",
        response: "Hello! I am your Frontier AI Routing Gateway assistant. How can I assist you further today?",
        category: "SIMPLE",
        routed_model: "local-llama3-light",
        cache_hit: true,
        metrics: { latency: 0.002, cost: 0.0, quality_score: 0.8, total_tokens: 45 },
        guardrails: { passed: true, redactions: [], threats: [] }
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
      // Local updates in offline mode
      setSettings(prev => ({
        ...prev,
        routing_profile: newProfile,
        cache_threshold: parseFloat(newThreshold)
      }));
      alert('Mock settings committed successfully (Offline Mode).');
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
      // Local mockup prompt addition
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

    // Check if it's a simulated cache hit (queries identical to history)
    const isMockCache = logs.some(l => l.query.trim().toLowerCase() === playgroundPrompt.trim().toLowerCase());

    if (isMockCache) {
      setTraceStep(6);
      await new Promise(r => setTimeout(r, 200));
    } else {
      // 3. Classification (0.5s delay)
      setTraceStep(3);
      await new Promise(r => setTimeout(r, 700));

      // 4. Model Execution (1.0s delay)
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
        fetchTelemetry(); // Refresh metrics and logs
      }
    } catch (e) {
      // Simulation fallback when backend is offline
      let cat = 'SIMPLE';
      if (playgroundPrompt.toLowerCase().includes('python') || playgroundPrompt.toLowerCase().includes('function') || playgroundPrompt.toLowerCase().includes('javascript')) {
        cat = 'CODING';
      } else if (playgroundPrompt.toLowerCase().includes('solve') || playgroundPrompt.toLowerCase().includes('explain') || playgroundPrompt.toLowerCase().includes('physics')) {
        cat = 'REASONING';
      }

      let model = 'gemini-1.5-flash';
      if (selectedProfile === 'Cost-optimized') model = cat === 'SIMPLE' ? 'local-llama3-light' : 'gemini-1.5-flash';
      else if (selectedProfile === 'Quality-optimized') model = cat === 'CODING' ? 'gemini-1.5-pro' : 'claude-3-5-sonnet';

      let respStr = "This is a mockup response generated by the gateway interface in sandbox mode.";
      if (cat === 'CODING') {
        respStr = "```python\ndef sample_code():\n    # Generated in offline sandbox mode\n    print(\"Hello world!\")\n```";
      } else if (cat === 'REASONING') {
        respStr = "### Mathematical Solution:\nWe prove the identity holds under all boundary definitions. Q.E.D.";
      }

      const mockRes = {
        query: playgroundPrompt,
        sanitized_query: playgroundPrompt,
        response: respStr,
        category: cat,
        category_scores: { "SIMPLE": cat === 'SIMPLE' ? 0.8 : 0.1, "CODING": cat === 'CODING' ? 0.9 : 0.05, "REASONING": cat === 'REASONING' ? 0.85 : 0.05 },
        routed_model: model,
        cache_hit: isMockCache,
        metrics: {
          latency: isMockCache ? 0.003 : 0.65,
          input_tokens: playgroundPrompt.split(' ').length,
          output_tokens: 85,
          total_tokens: playgroundPrompt.split(' ').length + 85,
          cost: isMockCache ? 0.0 : 0.00012,
          quality_score: 0.88,
          router_accuracy: 0.92,
          is_compliant: true
        },
        guardrails: { passed: true, redactions: [], threats: [] }
      };

      setPlaygroundResult(mockRes);
      // Append to local logs
      setLogs(prev => [
        {
          timestamp: Date.now() / 1000,
          query: playgroundPrompt,
          sanitized_query: playgroundPrompt,
          response: respStr,
          category: cat,
          routed_model: model,
          cache_hit: isMockCache,
          metrics: mockRes.metrics,
          guardrails: mockRes.guardrails
        },
        ...prev
      ]);
    } finally {
      setIsLoading(false);
      setTraceStep(0);
    }
  };

  // Human readable timestamp formatter
  const formatTime = (ts) => {
    if (!ts) return '';
    const date = new Date(ts * 1000);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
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
                <p className="header-subtitle">Real-time system costs, semantic cache optimizations, and latency profiles</p>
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
                  <span className="stat-title">Cost Saved</span>
                  <div className="stat-icon-wrap">
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                </div>
                <p className="stat-value">${metrics.cost_saved.toFixed(5)}</p>
                <div className="stat-trend trend-up">
                  <span>▲ 98.4%</span> vs baseline static route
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
                    <th>Tokens</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.slice(0, 5).map((log, index) => (
                    <tr key={index}>
                      <td>{formatTime(log.timestamp)}</td>
                      <td>{log.query}</td>
                      <td>
                        <span className={`badge-tag ${log.cache_hit ? 'cache' : log.routed_model.includes('pro') ? 'pro' : 'flash'}`}>
                          {log.routed_model}
                        </span>
                      </td>
                      <td>{log.category}</td>
                      <td>{log.metrics.latency.toFixed(3)}s</td>
                      <td>{log.metrics.total_tokens || log.metrics.output_tokens + log.metrics.input_tokens}</td>
                      <td>
                        <span style={{ color: log.guardrails.passed ? 'var(--color-emerald)' : 'var(--color-rose)', fontWeight: 'bold' }}>
                          {log.guardrails.passed ? 'PASSED' : 'BLOCKED'}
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
                <p className="header-subtitle">Interact with the semantic router, inspect traces, and evaluate safety sanitizers</p>
              </div>
            </header>

            <section className="playground-section">
              <div className="card-panel">
                <label className="input-label">Describe your query task or enter natural language prompt</label>
                <textarea
                  className="textarea-input"
                  placeholder="e.g. write a high-performance python API to filter records..."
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
                    <div className="step-num">3</div>
                    <div className="step-info">
                      <p className="step-title">Intent Classifier</p>
                      <p className="step-desc">Zero-shot categorization using semantic TF-IDF</p>
                    </div>
                    {playgroundResult && !playgroundResult.cache_hit && (
                      <span className="step-badge highlight">{playgroundResult.category}</span>
                    )}
                  </div>

                  <div className={`pipeline-step ${traceStep === 4 ? 'active' : traceStep > 4 || (playgroundResult && !playgroundResult.cache_hit) ? 'success' : ''}`}>
                    <div className="step-num">4</div>
                    <div className="step-info">
                      <p className="step-title">Dynamic Route Dispatcher</p>
                      <p className="step-desc">Forwarding to {selectedProfile} profile engine</p>
                    </div>
                    {playgroundResult && !playgroundResult.cache_hit && (
                      <span className="step-badge success" style={{ fontSize: '0.65rem' }}>{playgroundResult.routed_model}</span>
                    )}
                  </div>

                  <div className={`pipeline-step ${traceStep === 5 ? 'active' : traceStep > 5 || playgroundResult ? 'success' : ''}`}>
                    <div className="step-num">5</div>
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
