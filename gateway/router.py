import re
import math
from typing import Dict, Any, Tuple, List
from gateway.semantic_cache import STOP_WORDS
from gateway.config import settings

# Prototype Exemplar Queries for Zero-Shot Classification
EXEMPLARS = {
    "SIMPLE": [
        "hello", "hi there", "how are you", "what is your name", "who are you", 
        "tell me a joke", "what is the capital of France", "help me with standard tasks",
        "write a short greeting", "summarize this short text"
    ],
    "CODING": [
        "write a python function to merge lists", "debug this javascript loop error",
        "create a react component for a button", "sql query to find second highest salary",
        "how to implement quicksort in cpp", "explain the difference between let and var",
        "write a bash script to backup database", "parse json in rust code"
    ],
    "REASONING": [
        "solve this math word problem: if a train travels at 60mph...",
        "explain the difference between general relativity and quantum mechanics",
        "analyze the economic impact of carbon tax", "solve for x in the equation 3x + 5 = 20",
        "what are the philosophical implications of artificial consciousness",
        "evaluate this logical argument: all men are mortal...",
        "design a system architecture for a high-traffic e-commerce platform"
    ]
}

# Failover fallback mapping
FAILOVER_MAP = {
    "claude-3-5-sonnet": ["gemini-1.5-pro", "gpt-4o", "gemini-1.5-flash"],
    "gemini-1.5-pro": ["gpt-4o", "gemini-1.5-flash", "gpt-4o-mini"],
    "gpt-4o": ["gemini-1.5-pro", "gemini-1.5-flash", "gpt-4o-mini"],
    "gemini-1.5-flash": ["gpt-4o-mini", "local-llama3-light"],
    "gpt-4o-mini": ["gemini-1.5-flash", "local-llama3-light"],
    "local-llama3-light": ["gemini-1.5-flash", "gpt-4o-mini"]
}

class AdaptiveLLMRouter:
    def __init__(self):
        # Initialize dynamic health ledger for active model tracking
        self.model_health: Dict[str, Dict[str, Any]] = {}
        for model, metrics in settings.MODEL_METRICS.items():
            self.model_health[model] = {
                "status": "online", # "online" | "degraded" | "offline"
                "consecutive_errors": 0,
                "latency_moving_avg": metrics["latency_baseline"],
                "requests_count": 0,
                "failover_count": 0
            }

    def _tokenize(self, text: str) -> List[str]:
        text = text.lower()
        text = re.sub(r'[^a-z0-9\s]', '', text)
        return [t for t in text.split() if t not in STOP_WORDS]

    def _get_tf_vector(self, tokens: List[str]) -> Dict[str, float]:
        vector = {}
        for token in tokens:
            vector[token] = vector.get(token, 0.0) + 1.0
        sq_sum = sum(v ** 2 for v in vector.values())
        if sq_sum > 0:
            magnitude = math.sqrt(sq_sum)
            for token in vector:
                vector[token] /= magnitude
        return vector

    def _cosine_similarity(self, vec1: Dict[str, float], vec2: Dict[str, float]) -> float:
        dot_product = 0.0
        for token, val in vec1.items():
            if token in vec2:
                dot_product += val * vec2[token]
        return dot_product

    def classify_query(self, query: str) -> Tuple[str, Dict[str, float]]:
        """
        Classifies query into SIMPLE, CODING, or REASONING using Exemplar Cosine Similarity.
        """
        query_tokens = self._tokenize(query)
        if not query_tokens:
            return "SIMPLE", {"SIMPLE": 1.0, "CODING": 0.0, "REASONING": 0.0}

        query_vector = self._get_tf_vector(query_tokens)
        
        scores = {}
        for category, examples in EXEMPLARS.items():
            max_score = 0.0
            for ex in examples:
                ex_tokens = self._tokenize(ex)
                ex_vector = self._get_tf_vector(ex_tokens)
                sim = self._cosine_similarity(query_vector, ex_vector)
                if sim > max_score:
                    max_score = sim
            scores[category] = max_score

        # Normalize scores so they sum to 1.0
        total_score = sum(scores.values())
        if total_score > 0:
            scores = {k: v / total_score for k, v in scores.items()}
        else:
            scores = {"SIMPLE": 1.0, "CODING": 0.0, "REASONING": 0.0}

        # Select category with highest score
        assigned = max(scores, key=scores.get)
        
        # Override rule: search for programming syntax/keywords
        code_keywords = ["function", "class", "def ", "import ", "const ", "let ", "select ", "from ", "where ", "public class", "fn "]
        if assigned != "CODING":
            if any(kw in query.lower() for kw in code_keywords):
                assigned = "CODING"
                scores["CODING"] = max(scores["CODING"], 0.6)
                # Re-normalize
                tot = sum(scores.values())
                scores = {k: v / tot for k, v in scores.items()}

        return assigned, scores

    def report_metrics(self, model_name: str, success: bool, latency: float) -> None:
        """
        Closed feedback loop updating model health based on active server diagnostics.
        """
        if model_name not in self.model_health:
            return

        health = self.model_health[model_name]
        health["requests_count"] += 1

        if success:
            health["consecutive_errors"] = 0
            # Exponential Moving Average (EMA) for latency smoothing (alpha = 0.2)
            health["latency_moving_avg"] = round((0.8 * health["latency_moving_avg"]) + (0.2 * latency), 3)
            
            # Reset status if it was offline/degraded
            baseline = settings.MODEL_METRICS.get(model_name, {}).get("latency_baseline", 0.5)
            if health["latency_moving_avg"] > baseline * 3:
                health["status"] = "degraded"
            else:
                health["status"] = "online"
        else:
            health["consecutive_errors"] += 1
            if health["consecutive_errors"] >= 2:
                health["status"] = "offline"

    def route(self, category: str, profile: str = "Balanced") -> Tuple[str, bool, str]:
        """
        Determines the optimal model with adaptive error/latency failover routines.
        Returns:
            Tuple[selected_model, failover_triggered: bool, failover_reason: str]
        """
        profile = profile.capitalize()
        primary_model = ""

        # 1. Base Routing Selection
        if profile == "Cost-optimized":
            if category == "SIMPLE": primary_model = "local-llama3-light"
            elif category == "CODING": primary_model = "gemini-1.5-flash"
            else: primary_model = "gemini-1.5-flash"

        elif profile == "Quality-optimized":
            if category == "SIMPLE": primary_model = "gemini-1.5-flash"
            elif category == "CODING": primary_model = "gemini-1.5-pro"
            else: primary_model = "claude-3-5-sonnet"

        elif profile == "Latency-optimized":
            if category == "SIMPLE": primary_model = "local-llama3-light"
            elif category == "CODING": primary_model = "gpt-4o-mini"
            else: primary_model = "gemini-1.5-flash"

        else: # Balanced (Default)
            if category == "SIMPLE": primary_model = "gemini-1.5-flash"
            elif category == "CODING": primary_model = "gemini-1.5-pro"
            else: primary_model = "gemini-1.5-pro"

        # 2. Health & Failover Check
        health = self.model_health.get(primary_model, {"status": "online", "latency_moving_avg": 0.0})
        baseline = settings.MODEL_METRICS.get(primary_model, {}).get("latency_baseline", 0.5)

        is_offline = health["status"] == "offline"
        is_degraded = health["status"] == "degraded" or (health["latency_moving_avg"] > baseline * 3)

        if is_offline or is_degraded:
            reason = "Outage (OFFLINE)" if is_offline else f"Latency Spike ({health['latency_moving_avg']}s vs baseline {baseline}s)"
            
            # Check backup models in priority order
            backups = FAILOVER_MAP.get(primary_model, [])
            for backup in backups:
                backup_health = self.model_health.get(backup, {"status": "online"})
                if backup_health["status"] == "online":
                    self.model_health[primary_model]["failover_count"] += 1
                    return backup, True, f"Dynamic Failover from '{primary_model}' due to {reason}"

        return primary_model, False, ""

    def get_health_status(self) -> Dict[str, Any]:
        """
        Returns full health database for metrics telemetry visualization.
        """
        return self.model_health

router = AdaptiveLLMRouter()
