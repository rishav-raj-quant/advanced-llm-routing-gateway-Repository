import re
import math
from typing import Dict, Any, Tuple, List
from gateway.semantic_cache import STOP_WORDS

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

class LLMRouter:
    def __init__(self):
        pass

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
        Returns:
            Tuple[assigned_category, category_scores]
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

        # Normalize scores so they sum to 1.0 for better API visualization
        total_score = sum(scores.values())
        if total_score > 0:
            scores = {k: v / total_score for k, v in scores.items()}
        else:
            scores = {"SIMPLE": 1.0, "CODING": 0.0, "REASONING": 0.0}

        # Select category with highest score
        assigned = max(scores, key=scores.get)
        
        # Override rule: search for programming syntax/keywords in prompt to catch edge cases
        code_keywords = ["function", "class", "def ", "import ", "const ", "let ", "select ", "from ", "where ", "public class", "fn "]
        if assigned != "CODING":
            if any(kw in query.lower() for kw in code_keywords):
                assigned = "CODING"
                scores["CODING"] = max(scores["CODING"], 0.6)
                # Re-normalize
                tot = sum(scores.values())
                scores = {k: v / tot for k, v in scores.items()}

        return assigned, scores

    def route(self, category: str, profile: str = "Balanced") -> str:
        """
        Routes the request to the optimal model based on Category and Routing Profile.
        Profiles:
            - Cost-Optimized: Prefers cheapest models (gemini-1.5-flash or local-llama3-light)
            - Quality-Optimized: Prefers high-end models (gemini-1.5-pro, claude-3-5-sonnet, gpt-4o)
            - Latency-Optimized: Prefers faster models (local-llama3-light, gemini-1.5-flash, gpt-4o-mini)
            - Balanced: Optimal trade-off
        """
        profile = profile.capitalize()
        
        if profile == "Cost-optimized":
            if category == "SIMPLE":
                return "local-llama3-light"
            elif category == "CODING":
                return "gemini-1.5-flash"
            else: # REASONING
                return "gemini-1.5-flash"

        elif profile == "Quality-optimized":
            if category == "SIMPLE":
                return "gemini-1.5-flash"
            elif category == "CODING":
                return "gemini-1.5-pro"
            else: # REASONING
                return "claude-3-5-sonnet"

        elif profile == "Latency-optimized":
            if category == "SIMPLE":
                return "local-llama3-light"
            elif category == "CODING":
                return "gpt-4o-mini"
            else: # REASONING
                return "gemini-1.5-flash"

        else:  # Balanced (Default)
            if category == "SIMPLE":
                return "gemini-1.5-flash"
            elif category == "CODING":
                return "gemini-1.5-pro"
            else: # REASONING
                return "gemini-1.5-pro"

router = LLMRouter()
