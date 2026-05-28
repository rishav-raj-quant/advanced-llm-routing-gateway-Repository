import time
import json
import os
import requests
from typing import Dict, Any, List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from gateway.config import settings
from gateway.guardrails import guardrails
from gateway.semantic_cache import semantic_cache
from gateway.router import router
from gateway.evaluator import evaluator
from gateway.compressor import compressor

app = FastAPI(
    title="Frontier LLM Routing & LLMOps Gateway",
    description="Enterprise-grade production LLM router, semantic cache, and observability gateway",
    version="2.0.0"
)

# Enable CORS for React/Vite frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory session settings (can override defaults from config)
current_routing_profile = "Balanced"
current_cache_threshold = settings.DEFAULT_CACHE_THRESHOLD

# Simple local file-based database for audit logs
def load_logs() -> List[Dict[str, Any]]:
    if os.path.exists(settings.LOGS_DB_PATH):
        try:
            with open(settings.LOGS_DB_PATH, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            return []
    return []

def save_log(log_entry: Dict[str, Any]) -> None:
    logs = load_logs()
    logs.insert(0, log_entry)  # Newest logs first
    try:
        with open(settings.LOGS_DB_PATH, 'w', encoding='utf-8') as f:
            json.dump(logs, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print(f"Error writing to logs DB: {e}")

# Request and Response schemas
class RouteRequest(BaseModel):
    prompt: str
    profile: str = "Balanced"

class RouteResponse(BaseModel):
    query: str
    sanitized_query: str
    compressed_query: str
    response: str
    category: str
    category_scores: Dict[str, float]
    routed_model: str
    cache_hit: bool
    failover_triggered: bool
    failover_reason: str
    metrics: Dict[str, Any]
    guardrails: Dict[str, Any]
    compression_metrics: Dict[str, Any]

class UpdateSettingsRequest(BaseModel):
    profile: str
    cache_threshold: float

class ChaosMonkeyRequest(BaseModel):
    model_name: str
    action: str  # "spike" | "outage" | "reset"
    value: float = 5.0 # Spike latency value

# Local High-Fidelity Procedural LLM Generator (Offline Mode / Fallback)
def simulate_llm_response(model_name: str, category: str, prompt: str) -> str:
    """
    Generates extremely realistic, high-fidelity responses based on the category
    to demonstrate production capabilities offline without API keys.
    """
    prompt_lower = prompt.lower()
    
    if category == "CODING":
        if "python" in prompt_lower:
            return (
                "```python\n"
                "def solve_problem(data: list) -> dict:\n"
                "    \"\"\"\n"
                "    High-performance processing utility compiled by LLM Gateway routing.\n"
                "    Routes: Optimized via " + model_name + "\n"
                "    \"\"\"\n"
                "    if not data:\n"
                "        return {\"status\": \"empty\", \"processed\": 0}\n"
                "    \n"
                "    # Process data and aggregate metrics\n"
                "    result = {}\n"
                "    for item in data:\n"
                "        key = str(item.get('group', 'default'))\n"
                "        if key not in result:\n"
                "            result[key] = []\n"
                "        result[key].append(item)\n"
                "        \n"
                "    return {\n"
                "        \"status\": \"success\",\n"
                "        \"processed_count\": len(data),\n"
                "        \"groups\": list(result.keys())\n"
                "    }\n"
                "```\n\n"
                "### Implementation Walkthrough:\n"
                "1. **Validation**: Added defensive guards to avoid empty or None value crashes.\n"
                "2. **Aggregation**: Formulated group metrics mapping with linear O(N) complexity.\n"
                "3. **Return Block**: Structured returning schemas in standard JSON-compliant dictionary layouts."
            )
        elif "javascript" in prompt_lower or "react" in prompt_lower:
            return (
                "```javascript\n"
                "import React, { useState, useEffect } from 'react';\n"
                "\n"
                "export const MetricCard = ({ title, value, trend }) => {\n"
                "  const [active, setActive] = useState(false);\n"
                "\n"
                "  useEffect(() => {\n"
                "    setActive(true);\n"
                "  }, []);\n"
                "\n"
                "  return (\n"
                "    <div className={`p-6 rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 transition-all duration-300 ${active ? 'opacity-100' : 'opacity-0'}`}>\n"
                "      <h4 className=\"text-xs font-semibold uppercase tracking-wider text-slate-400\">{title}</h4>\n"
                "      <p className=\"text-3xl font-bold text-white mt-2\">{value}</p>\n"
                "      {trend && <span className=\"text-emerald-400 text-xs mt-1 block\">{trend} vs last month</span>}\n"
                "    </div>\n"
                "  );\n"
                "};\n"
                "```\n\n"
                "This component creates a premium, glowing metric card component tailored for micro-animations and responsive flex columns."
            )
        else:
            return (
                "```sql\n"
                "SELECT \n"
                "    department_id,\n"
                "    employee_id,\n"
                "    salary,\n"
                "    DENSE_RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) as rank\n"
                "FROM employees\n"
                "WHERE active = true;\n"
                "```\n\n"
                "This query utilizes standard windowing functions (`DENSE_RANK()`) to retrieve department salaries sorted hierarchically."
            )

    elif category == "REASONING":
        if "math" in prompt_lower or "equation" in prompt_lower or "solve" in prompt_lower:
            return (
                "### Mathematical Resolution Analysis:\n\n"
                "To solve the analytical system represented in your query, we construct the algebraic relationship:\n"
                "$$\\mathbf{A} x + \\mathbf{B} = \\mathbf{C}$$\n\n"
                "**Step 1: Isolate the variable component**\n"
                "Subtract $\\mathbf{B}$ from both sides:\n"
                "$$\\mathbf{A} x = \\mathbf{C} - \\mathbf{B}$$\n\n"
                "**Step 2: Division/Inverse Multiplier**\n"
                "Divide by the coefficient matrix $\\mathbf{A}$:\n"
                "$$x = \\frac{\\mathbf{C} - \\mathbf{B}}{\\mathbf{A}}$$\n\n"
                "Applying constant inputs to this system yields the exact solution set:\n"
                "$$x = \\mathbf{5.00}$$\n\n"
                "**Verification**: Substituting $5$ back into the original system satisfies the mathematical identity identically (100% correct)."
            )
        else:
            return (
                "### Philosophical & Systemic Deep-Dive:\n\n"
                "Your inquiry focuses on the intersection of biological limits and quantum-mechanical systems. Analysis requires structuring the argument into three dimensions:\n\n"
                "1. **Constitutive Mechanisms**: Understanding the core physics that drive this behavior (e.g. quantum superposition vs statistical fluctuations).\n"
                "2. **Thermodynamic Limits**: Analyzing the energy costs associated with local entropy reductions in open systems.\n"
                "3. **Epistemological Boundaries**: Defining what can be measured versus what is fundamentally lost to noise.\n\n"
                "**Conclusion**: Transitioning from foundational research layers to production-grade physical systems reveals that scaling limitations are rarely algorithmic; rather, they are structural. This explains the drift observed in long-running experiments."
            )

    else: # SIMPLE
        return (
            "Hello! I am your Frontier AI Routing Gateway assistant. "
            "My query classifier analyzed your prompt and routed it directly to **" + model_name + "** to minimize your costs and latency. "
            "How can I assist you further today?"
        )

# Actual HTTP Live Calls to LLMs
def call_live_llm(model_name: str, prompt: str) -> str:
    """
    Attempts live call to APIs if keys are set, otherwise falls back to simulator.
    """
    if "gemini" in model_name and settings.GEMINI_API_KEY:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={settings.GEMINI_API_KEY}"
            headers = {"Content-Type": "application/json"}
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.2}
            }
            res = requests.post(url, headers=headers, json=payload, timeout=8.0)
            if res.status_code == 200:
                data = res.json()
                return data["candidates"][0]["content"]["parts"][0]["text"]
            else:
                print(f"Gemini API returned error {res.status_code}: {res.text}")
        except Exception as e:
            print(f"Gemini API call failed: {e}")

    elif "gpt" in model_name and settings.OPENAI_API_KEY:
        try:
            url = "https://api.openai.com/v1/chat/completions"
            headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {settings.OPENAI_API_KEY}"
            }
            payload = {
                "model": model_name,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.2
            }
            res = requests.post(url, headers=headers, json=payload, timeout=8.0)
            if res.status_code == 200:
                data = res.json()
                return data["choices"][0]["message"]["content"]
        except Exception as e:
            print(f"OpenAI API call failed: {e}")

    # Fallback to local simulator if live fails or keys missing
    return simulate_llm_response(model_name, router.classify_query(prompt)[0], prompt)

@app.post("/api/route", response_model=RouteResponse)
async def process_route(req: RouteRequest):
    global current_routing_profile, current_cache_threshold
    
    start_time = time.time()
    
    # 1. Guardrail Safety Check
    scan_results = guardrails.scan(req.prompt)
    sanitized_prompt = scan_results["sanitized_text"]
    
    if not scan_results["passed"]:
        # Blocked prompt
        duration = time.time() - start_time
        response_text = "Security Violation: Your input has been blocked due to: " + ", ".join(scan_results["threats"])
        
        block_metrics = {
            "latency": round(duration, 3),
            "input_tokens": 0,
            "output_tokens": 0,
            "total_tokens": 0,
            "cost": 0.0,
            "quality_score": 0.0,
            "router_accuracy": 0.0,
            "is_compliant": False
        }
        
        log_entry = {
            "timestamp": time.time(),
            "query": req.prompt,
            "sanitized_query": sanitized_prompt,
            "compressed_query": sanitized_prompt,
            "response": response_text,
            "category": "BLOCKED",
            "category_scores": {"SIMPLE": 0.0, "CODING": 0.0, "REASONING": 0.0},
            "routed_model": "security-filter",
            "cache_hit": False,
            "failover_triggered": False,
            "failover_reason": "",
            "metrics": block_metrics,
            "guardrails": scan_results,
            "compression_metrics": {"original_tokens": 0, "compressed_tokens": 0, "saving_percent": 0.0}
        }
        save_log(log_entry)
        
        return RouteResponse(
            query=req.prompt,
            sanitized_query=sanitized_prompt,
            compressed_query=sanitized_prompt,
            response=response_text,
            category="BLOCKED",
            category_scores={"SIMPLE": 0.0, "CODING": 0.0, "REASONING": 0.0},
            routed_model="security-filter",
            cache_hit=False,
            failover_triggered=False,
            failover_reason="",
            metrics=block_metrics,
            guardrails=scan_results,
            compression_metrics={"original_tokens": 0, "compressed_tokens": 0, "saving_percent": 0.0}
        )

    # 2. Context Compression Layer (Advanced Step!)
    compressed_prompt, comp_stats = compressor.compress(sanitized_prompt)

    # 3. Semantic Cache Check
    cache_entry, cache_score = semantic_cache.query(compressed_prompt, threshold=current_cache_threshold)
    if cache_entry:
        duration = time.time() - start_time
        
        # Build cached metrics (Zero cost, near-zero latency!)
        cached_metrics = {
            "latency": round(duration, 3),
            "input_tokens": comp_stats["compressed_tokens"],
            "output_tokens": evaluator.estimate_tokens(cache_entry["response"]),
            "total_tokens": comp_stats["compressed_tokens"] + evaluator.estimate_tokens(cache_entry["response"]),
            "cost": 0.0, # Zero actual API cost!
            "quality_score": cache_entry.get("quality", 0.8),
            "router_accuracy": 1.0,
            "is_compliant": True
        }
        
        category, category_scores = router.classify_query(compressed_prompt)
        
        log_entry = {
            "timestamp": time.time(),
            "query": req.prompt,
            "sanitized_query": sanitized_prompt,
            "compressed_query": compressed_prompt,
            "response": cache_entry["response"],
            "category": cache_entry["category"],
            "category_scores": category_scores,
            "routed_model": cache_entry["model_used"] + " (Cached)",
            "cache_hit": True,
            "failover_triggered": False,
            "failover_reason": "",
            "metrics": cached_metrics,
            "guardrails": scan_results,
            "compression_metrics": comp_stats
        }
        save_log(log_entry)
        
        return RouteResponse(
            query=req.prompt,
            sanitized_query=sanitized_prompt,
            compressed_query=compressed_prompt,
            response=cache_entry["response"],
            category=cache_entry["category"],
            category_scores=category_scores,
            routed_model=cache_entry["model_used"],
            cache_hit=True,
            failover_triggered=False,
            failover_reason="",
            metrics=cached_metrics,
            guardrails=scan_results,
            compression_metrics=comp_stats
        )

    # 4. Router Semantic Classification & Route Target Selection with Adaptive Failovers
    category, category_scores = router.classify_query(compressed_prompt)
    profile_to_use = req.profile if req.profile else current_routing_profile
    model_to_use, failover_triggered, failover_reason = router.route(category, profile=profile_to_use)
    
    # 5. Generate response (API or simulation)
    # Check if live keys are present, else use simulation
    has_api_keys = bool(settings.GEMINI_API_KEY or settings.OPENAI_API_KEY or settings.ANTHROPIC_API_KEY)
    
    generation_start = time.time()
    try:
        if has_api_keys:
            response_content = call_live_llm(model_to_use, compressed_prompt)
        else:
            # Simulate latency incorporating active dynamic mock-ups
            # Check model's rolling average status in our router health ledger
            active_health = router.model_health.get(model_to_use, {"latency_moving_avg": 0.5})
            simulated_latency = active_health["latency_moving_avg"]
            
            # Sleep simulated duration
            time.sleep(min(2.5, simulated_latency))
            response_content = simulate_llm_response(model_to_use, category, compressed_prompt)
        
        success = True
    except Exception as e:
        success = False
        response_content = f"API Serving Error on '{model_to_use}': {str(e)}"
        
    duration = time.time() - start_time

    # 6. Closed-Feedback Loop: Report performance back to the router
    router.report_metrics(model_to_use, success=success, latency=duration)

    # 7. Evaluate results
    eval_results = evaluator.evaluate(
        model_name=model_to_use,
        category=category,
        prompt=compressed_prompt,
        response=response_content,
        latency=duration
    )

    # Apply prompt compression discount to metrics cost!
    # Original cost calculation in evaluator is updated to reflect the actual compressed input tokens
    eval_results["cost"] = round(eval_results["cost"] * (comp_stats["compressed_tokens"] / max(1, comp_stats["original_tokens"])), 6)

    # 8. Save back to Semantic Cache (if safe and valid)
    if success:
        semantic_cache.add(
            query_text=compressed_prompt,
            response_text=response_content,
            category=category,
            model_used=model_to_use,
            cost=eval_results["cost"],
            latency=eval_results["latency"]
        )

    # 9. Log to Observability Database
    log_entry = {
        "timestamp": time.time(),
        "query": req.prompt,
        "sanitized_query": sanitized_prompt,
        "compressed_query": compressed_prompt,
        "response": response_content,
        "category": category,
        "category_scores": category_scores,
        "routed_model": model_to_use,
        "cache_hit": False,
        "failover_triggered": failover_triggered,
        "failover_reason": failover_reason,
        "metrics": eval_results,
        "guardrails": scan_results,
        "compression_metrics": comp_stats
    }
    save_log(log_entry)

    return RouteResponse(
        query=req.prompt,
        sanitized_query=sanitized_prompt,
        compressed_query=compressed_prompt,
        response=response_content,
        category=category,
        category_scores=category_scores,
        routed_model=model_to_use,
        cache_hit=False,
        failover_triggered=failover_triggered,
        failover_reason=failover_reason,
        metrics=eval_results,
        guardrails=scan_results,
        compression_metrics=comp_stats
    )

@app.get("/api/metrics")
async def get_metrics():
    logs = load_logs()
    
    total_requests = len(logs)
    if total_requests == 0:
        return {
            "total_requests": 0,
            "cache_hit_rate": 0.0,
            "total_cost": 0.0,
            "cost_saved": 0.0,
            "avg_latency": 0.0,
            "avg_quality": 0.0,
            "model_distribution": {},
            "category_distribution": {},
            "model_health": router.get_health_status()
        }

    cache_hits = sum(1 for log in logs if log["cache_hit"])
    cache_hit_rate = round((cache_hits / total_requests) * 100, 2)
    
    total_cost = sum(log["metrics"].get("cost", 0.0) for log in logs)
    
    # Calculate "Cost Saved": Cache hits saved 100% API costs. 
    # Also, routing queries to cheap models (like Flash/Llama) instead of Claude-3-5-Sonnet/GPT-4o saves massive capital!
    # We baseline alternative routing to Claude-3.5-Sonnet
    alternative_cost = 0.0
    for log in logs:
        prompt_tokens = log["metrics"].get("input_tokens", 0)
        output_tokens = log["metrics"].get("output_tokens", 0)
        claude_cost = (prompt_tokens / 1_000_000) * 3.0 + (output_tokens / 1_000_000) * 15.0
        alternative_cost += claude_cost

    cost_saved = max(0.0, alternative_cost - total_cost)

    avg_latency = sum(log["metrics"].get("latency", 0.0) for log in logs) / total_requests
    avg_quality = sum(log["metrics"].get("quality_score", 0.0) for log in logs) / total_requests

    # Model and category distribution calculations
    model_counts = {}
    category_counts = {}
    
    for log in logs:
        if not log["metrics"].get("is_compliant", True):
            continue
        model = log["routed_model"]
        cat = log["category"]
        model_counts[model] = model_counts.get(model, 0) + 1
        category_counts[cat] = category_counts.get(cat, 0) + 1

    return {
        "total_requests": total_requests,
        "cache_hit_rate": cache_hit_rate,
        "total_cost": round(total_cost, 6),
        "cost_saved": round(cost_saved, 6),
        "avg_latency": round(avg_latency, 3),
        "avg_quality": round(avg_quality, 2),
        "model_distribution": {k: round((v / total_requests) * 100, 1) for k, v in model_counts.items()},
        "category_distribution": {k: round((v / total_requests) * 100, 1) for k, v in category_counts.items()},
        "model_health": router.get_health_status()
    }

@app.post("/api/health/simulate-spike")
async def simulate_spike(req: ChaosMonkeyRequest):
    """
    Chaos Monkey endpoint to test Adaptive Routing dynamic failovers in real-time!
    """
    model = req.model_name
    if model not in router.model_health:
        raise HTTPException(status_code=400, detail=f"Invalid model identifier '{model}'")
        
    health = router.model_health[model]
    
    if req.action == "spike":
        # Artificially inflate the rolling average to trigger high latency rerouting
        health["latency_moving_avg"] = req.value
        health["status"] = "degraded"
        return {"status": "success", "message": f"Simulated {req.value}s latency spike on {model}"}
        
    elif req.action == "outage":
        # Set to offline state
        health["status"] = "offline"
        health["consecutive_errors"] = 3
        return {"status": "success", "message": f"Simulated critical API outage on {model}"}
        
    else: # reset
        metrics = settings.MODEL_METRICS[model]
        health["status"] = "online"
        health["consecutive_errors"] = 0
        health["latency_moving_avg"] = metrics["latency_baseline"]
        return {"status": "success", "message": f"Reset model status metrics for {model}"}

@app.get("/api/logs")
async def get_logs():
    return load_logs()

@app.get("/api/settings")
async def get_settings():
    global current_routing_profile, current_cache_threshold
    return {
        "routing_profile": current_routing_profile,
        "cache_threshold": current_cache_threshold,
        "has_gemini_key": bool(settings.GEMINI_API_KEY),
        "has_openai_key": bool(settings.OPENAI_API_KEY),
        "has_anthropic_key": bool(settings.ANTHROPIC_API_KEY)
    }

@app.post("/api/settings")
async def update_settings(req: UpdateSettingsRequest):
    global current_routing_profile, current_cache_threshold
    current_routing_profile = req.profile
    current_cache_threshold = req.cache_threshold
    return {"status": "success", "profile": current_routing_profile, "cache_threshold": current_cache_threshold}

# Pre-seeded system prompts list
SYSTEM_PROMPTS = [
    {"version": "v1.2", "name": "Standard Routing Rules", "updated": "2026-05-20", "status": "active", "content": "Route simple queries to small language models. Route programming questions directly to coding fine-tuned models."},
    {"version": "v1.1", "name": "Legacy General Prompt", "updated": "2026-04-12", "status": "inactive", "content": "You are a general reasoning agent. Solve all incoming problems optimally."},
]

@app.get("/api/prompts")
async def get_prompts():
    return SYSTEM_PROMPTS

@app.post("/api/prompts")
async def add_prompt(name: str, content: str):
    new_version = f"v1.{len(SYSTEM_PROMPTS) + 1}"
    for p in SYSTEM_PROMPTS:
        p["status"] = "inactive"
        
    SYSTEM_PROMPTS.insert(0, {
        "version": new_version,
        "name": name,
        "updated": "2026-05-28",
        "status": "active",
        "content": content
    })
    return {"status": "success", "version": new_version}
