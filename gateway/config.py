import os
from dotenv import load_dotenv
from pydantic_settings import BaseSettings if False else object # Allow fallback

load_dotenv()

class Settings:
    # API Keys (Google Gemini is preferred, OpenAI and Anthropic as fallbacks)
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "")

    # Server Configuration
    PORT: int = int(os.getenv("PORT", "8000"))
    HOST: str = os.getenv("HOST", "0.0.0.0")

    # Routing Settings
    # Router weights can be dynamically set via API, default balances cost & quality
    DEFAULT_CACHE_THRESHOLD: float = float(os.getenv("CACHE_THRESHOLD", "0.85"))
    
    # Model Costs (per 1M tokens) - Estimated for simulation/calculation
    MODEL_METRICS = {
        "gemini-1.5-flash": {"input_cost": 0.075, "output_cost": 0.30, "latency_baseline": 0.4},
        "gemini-1.5-pro": {"input_cost": 1.25, "output_cost": 5.00, "latency_baseline": 1.2},
        "gpt-4o-mini": {"input_cost": 0.150, "output_cost": 0.60, "latency_baseline": 0.5},
        "gpt-4o": {"input_cost": 2.50, "output_cost": 10.00, "latency_baseline": 1.5},
        "claude-3-5-sonnet": {"input_cost": 3.00, "output_cost": 15.00, "latency_baseline": 1.4},
        "local-llama3-light": {"input_cost": 0.00, "output_cost": 0.00, "latency_baseline": 0.2}
    }

    # Storage Paths
    CACHE_DB_PATH: str = os.getenv("CACHE_DB_PATH", "semantic_cache.json")
    LOGS_DB_PATH: str = os.getenv("LOGS_DB_PATH", "gateway_logs.json")
    PROMPTS_DB_PATH: str = os.getenv("PROMPTS_DB_PATH", "prompts.json")

settings = Settings()
