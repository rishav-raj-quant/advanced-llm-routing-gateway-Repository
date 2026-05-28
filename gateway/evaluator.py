import time
from typing import Dict, Any
from gateway.config import settings

class QualityEvaluator:
    @staticmethod
    def estimate_tokens(text: str) -> int:
        # Simple high-fidelity approximation: 1 token ~= 4 characters or 0.75 words
        if not text:
            return 0
        words = text.split()
        return max(1, int(len(words) * 1.33))

    @classmethod
    def calculate_cost(cls, model_name: str, input_text: str, output_text: str) -> Tuple[float, int, int]:
        """
        Calculates estimated cost based on token estimates and model rates.
        Returns:
            Tuple[estimated_cost_usd, input_tokens, output_tokens]
        """
        input_tokens = cls.estimate_tokens(input_text)
        output_tokens = cls.estimate_tokens(output_text)
        
        metrics = settings.MODEL_METRICS.get(model_name, {"input_cost": 0.0, "output_cost": 0.0})
        
        # Costs in settings are per 1,000,000 tokens
        input_cost = (input_tokens / 1_000_000) * metrics["input_cost"]
        output_cost = (output_tokens / 1_000_000) * metrics["output_cost"]
        
        total_cost = input_cost + output_cost
        return total_cost, input_tokens, output_tokens

    @staticmethod
    def evaluate_quality(category: str, prompt: str, response: str) -> float:
        """
        Heuristic-based LLM response evaluation.
        Scores range from 0.0 to 1.0.
        """
        if not response or len(response.strip()) < 10:
            return 0.1

        score = 0.5  # Base score

        # Length check
        words_count = len(response.split())
        if words_count > 100:
            score += 0.1
        elif words_count < 20:
            score -= 0.1

        # Structure checks
        if category == "CODING":
            # Expect code blocks, import statements, comments, or technical keywords
            has_code_block = "```" in response
            has_keywords = any(kw in response.lower() for kw in ["class", "def", "function", "const", "var", "return"])
            if has_code_block:
                score += 0.25
            if has_keywords:
                score += 0.1
            # Penalty if it doesn't contain code or instructions
            if not has_code_block and not has_keywords:
                score -= 0.2

        elif category == "REASONING":
            # Expect paragraphs, bullet points, headers, or structured explanation
            has_structure = "\n\n" in response or "\n-" in response or "\n*" in response
            has_conjunctions = any(conj in response.lower() for kw in ["therefore", "however", "consequently", "because", "furthermore"])
            if has_structure:
                score += 0.2
            if has_conjunctions:
                score += 0.1
            if words_count > 150:
                score += 0.1

        else: # SIMPLE
            # Simple responses should be clean, direct, and concise
            if words_count < 80:
                score += 0.2
            else: # penalty for overly verbose basic chats
                score -= 0.1

        # Clamp score between 0.1 and 1.0
        return round(max(0.1, min(1.0, score)), 2)

    def evaluate(self, model_name: str, category: str, prompt: str, response: str, latency: float) -> Dict[str, Any]:
        """
        Compiles complete evaluation metrics block.
        """
        cost, in_tokens, out_tokens = self.calculate_cost(model_name, prompt, response)
        quality = self.evaluate_quality(category, prompt, response)

        # Base accuracy is slightly jittered based on quality for realistic analytics
        # Quality-optimized models yield higher fidelity
        model_tier_bonus = 0.1 if model_name in ["gemini-1.5-pro", "claude-3-5-sonnet", "gpt-4o"] else 0.0
        router_accuracy = min(1.0, round(quality + model_tier_bonus, 2))

        return {
            "latency": round(latency, 3),
            "input_tokens": in_tokens,
            "output_tokens": out_tokens,
            "total_tokens": in_tokens + out_tokens,
            "cost": round(cost, 6),
            "quality_score": quality,
            "router_accuracy": router_accuracy,
            "is_compliant": True # Assumed true post-guardrails
        }

from typing import Tuple
evaluator = QualityEvaluator()
