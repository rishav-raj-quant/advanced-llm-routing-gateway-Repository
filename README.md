# LLM Routing Gateway — FastAPI and React Prototype

This repository contains a local gateway experiment with a FastAPI backend and a React/Vite dashboard. It explores prompt filtering, simple request classification, prompt cleanup, caching, provider routing and request telemetry.

## Components

- `gateway/main.py` — API routes and request flow.
- `gateway/guardrails.py` — keyword-based prompt-injection checks and simple PII patterns.
- `gateway/router.py` — intent classification from example phrases and routing rules.
- `gateway/semantic_cache.py` — a local cache that compares normalized term-frequency vectors using cosine similarity.
- `gateway/compressor.py` — removes a small list of conversational filler phrases.
- `gateway/evaluator.py` — heuristic response scoring and estimated token/cost calculations.
- `frontend/` — React/Vite dashboard.
- `.github/workflows/ci.yml` — CI configuration.

## Live and offline modes

When provider keys are configured, the gateway attempts to call the selected provider. Without keys, it returns canned simulated responses. The offline mode is useful for exercising the request flow and dashboard, but those responses are not model-generated completions.

The cache is a term-frequency similarity cache, not an embedding-based semantic search system. The intent classifier uses hand-written exemplar phrases. Token counts and costs are estimates based on word counts and configured rates. The quality score and `router_accuracy` field are heuristics, not independently measured model accuracy.

## Run locally

Install the packages in `gateway/requirements.txt`, then start the API from the repository root:

```bash
uvicorn gateway.main:app --reload
```

Install the frontend dependencies and start Vite from `frontend/`:

```bash
npm install
npm run dev
```

Set provider keys in a local environment file only when testing live provider calls. Do not commit credentials.

## Limitations

The guardrails use keyword lists and regular expressions; they are not a complete security boundary. Prompt compression can change meaning, and a cache match can return an answer to a different but similar query. The system needs adversarial tests, provider-specific error handling, request authentication, rate limiting and measured latency/quality evaluation before any production use.

This is a local prototype. The earlier claims of sub-millisecond semantic caching and up to 70% cost savings are not supported by a reproducible benchmark in this repository.
