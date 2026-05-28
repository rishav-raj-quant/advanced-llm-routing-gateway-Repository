import json
import os
import math
from typing import Dict, Any, Tuple, Optional, List
from gateway.config import settings

# A curated set of common English stopwords to ignore in TF-IDF for better semantic matching
STOP_WORDS = {
    'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', "you're", "you've", "you'll", "you'd",
    'your', 'yours', 'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she', "she's", 'her', 'hers',
    'herself', 'it', "it's", 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves', 'what', 'which',
    'who', 'whom', 'this', 'that', "that'll", 'these', 'those', 'am', 'is', 'are', 'was', 'were', 'be', 'been',
    'being', 'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'a', 'an', 'the', 'and', 'but',
    'if', 'or', 'because', 'as', 'until', 'while', 'of', 'at', 'by', 'for', 'with', 'about', 'against',
    'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down',
    'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when',
    'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such',
    'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 's', 't', 'can', 'will', 'just',
    'don', "don't", 'should', "should've", 'now', 'd', 'll', 'm', 'o', 're', 've', 'y', 'ain', 'aren',
    "aren't", 'couldn', "couldn't", 'didn', "didn't", 'doesn', "doesn't", 'hadn', "hadn't", 'hasn', "hasn't",
    'haven', "haven't", 'isn', "isn't", 'ma', 'mightn', "mightn't", 'mustn', "mustn't", 'needn', "needn't",
    'shan', "shan't", 'shouldn', "shouldn't", 'wasn', "wasn't", 'weren', "weren't", 'won', "won't", 'wouldn',
    "wouldn't"
}

class SemanticCache:
    def __init__(self, db_path: str = settings.CACHE_DB_PATH):
        self.db_path = db_path
        self.cache: List[Dict[str, Any]] = []
        self.load_cache()

    def load_cache(self) -> None:
        if os.path.exists(self.db_path):
            try:
                with open(self.db_path, 'r', encoding='utf-8') as f:
                    self.cache = json.load(f)
            except Exception:
                self.cache = []
        else:
            self.cache = []

    def save_cache(self) -> None:
        try:
            with open(self.db_path, 'w', encoding='utf-8') as f:
                json.dump(self.cache, f, indent=2, ensure_ascii=False)
        except Exception as e:
            print(f"Error saving semantic cache: {e}")

    def _tokenize(self, text: str) -> List[str]:
        # Normalize text and split into words
        text = text.lower()
        # Keep alphanumeric characters and space
        text = re.sub(r'[^a-z0-9\s]', '', text)
        tokens = text.split()
        # Filter out stopwords and return
        return [t for t in tokens if t not in STOP_WORDS]

    def _get_tf_vector(self, tokens: List[str]) -> Dict[str, float]:
        vector = {}
        for token in tokens:
            vector[token] = vector.get(token, 0.0) + 1.0
        
        # Normalize vector to unit length
        sq_sum = sum(v ** 2 for v in vector.values())
        if sq_sum > 0:
            magnitude = math.sqrt(sq_sum)
            for token in vector:
                vector[token] /= magnitude
        return vector

    def _calculate_cosine_similarity(self, vec1: Dict[str, float], vec2: Dict[str, float]) -> float:
        dot_product = 0.0
        # Since vectors are unit normalized, dot product is the cosine similarity
        for token, val in vec1.items():
            if token in vec2:
                dot_product += val * vec2[token]
        return dot_product

    def query(self, query_text: str, threshold: float = settings.DEFAULT_CACHE_THRESHOLD) -> Tuple[Optional[Dict[str, Any]], float]:
        """
        Queries the semantic cache for a similar query.
        Returns:
            Tuple[Optional[ResultDict], similarity_score]
        """
        if not self.cache:
            return None, 0.0

        query_tokens = self._tokenize(query_text)
        if not query_tokens:
            return None, 0.0

        query_vector = self._get_tf_vector(query_tokens)
        
        best_match = None
        best_score = 0.0

        for entry in self.cache:
            entry_tokens = self._tokenize(entry["query"])
            if not entry_tokens:
                continue
            entry_vector = self._get_tf_vector(entry_tokens)
            
            score = self._calculate_cosine_similarity(query_vector, entry_vector)
            
            # Incorporate semantic overlap bonus if word counts are highly aligned
            # e.g., exact matches or near-exact phrasing
            if query_text.strip().lower() == entry["query"].strip().lower():
                score = 1.0

            if score > best_score:
                best_score = score
                best_match = entry

        if best_score >= threshold and best_match:
            return best_match, best_score
            
        return None, best_score

    def add(self, query_text: str, response_text: str, category: str, model_used: str, cost: float, latency: float) -> None:
        """
        Adds a new entry to the semantic cache.
        """
        # Avoid duplicate queries
        for entry in self.cache:
            if entry["query"].strip().lower() == query_text.strip().lower():
                # Update existing entry with newer statistics
                entry["response"] = response_text
                entry["category"] = category
                entry["model_used"] = model_used
                entry["cost"] = cost
                entry["latency"] = latency
                self.save_cache()
                return

        new_entry = {
            "query": query_text,
            "response": response_text,
            "category": category,
            "model_used": model_used,
            "cost": cost,
            "latency": latency
        }
        self.cache.append(new_entry)
        self.save_cache()

# Import re in module level helper
import re
semantic_cache = SemanticCache()
