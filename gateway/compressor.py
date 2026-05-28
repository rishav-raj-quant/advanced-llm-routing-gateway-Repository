import re
from typing import Dict, Any, Tuple

# Conversational fillers and low-information words commonly found in LLM prompts
CONVERSATIONAL_FILLERS = [
    r"\bhello\b", r"\bhi\b", r"\bhey\b", r"\bplease\b", r"\bkindly\b", 
    r"\bcould you\b", r"\bwould you mind\b", r"\bi was wondering if you could\b",
    r"\bcan you help me to\b", r"\bbasically\b", r"\bactually\b", r"\bhonestly\b",
    r"\bto be completely honest\b", r"\bin order to\b", r"\bas you know\b",
    r"\bso to speak\b", r"\bpretty much\b", r"\bsort of\b", r"\bkind of\b"
]

class PromptCompressor:
    def __init__(self):
        # Compile patterns for fast execution
        self.patterns = [re.compile(p, re.IGNORECASE) for p in CONVERSATIONAL_FILLERS]

    def compress(self, text: str) -> Tuple[str, Dict[str, Any]]:
        """
        Compresses input prompt by removing low-information fillers.
        Returns:
            Tuple[compressed_text, metrics_dict]
        """
        if not text:
            return "", {"original_words": 0, "compressed_words": 0, "saving_percent": 0.0}

        original_words = text.split()
        original_count = len(original_words)
        
        compressed_text = text
        
        # Apply conversational filter pruning
        for pattern in self.patterns:
            compressed_text = pattern.sub("", compressed_text)
            
        # Clean up double spaces or dangling punctuations left over
        compressed_text = re.sub(r'\s+', ' ', compressed_text).strip()
        compressed_text = re.sub(r'\s+([,.!?])', r'\1', compressed_text)

        compressed_words = compressed_text.split()
        compressed_count = len(compressed_words)

        # Calculate saving ratio (approximated tokens based on word splits)
        savings = 0.0
        if original_count > 0:
            savings = round(((original_count - compressed_count) / original_count) * 100, 1)

        # Guarantee we don't completely empty out prompts on short inputs
        if not compressed_text or compressed_count < 3:
            compressed_text = text
            savings = 0.0
            compressed_count = original_count

        return compressed_text, {
            "original_tokens": int(original_count * 1.33),
            "compressed_tokens": int(compressed_count * 1.33),
            "saving_percent": savings
        }

compressor = PromptCompressor()
