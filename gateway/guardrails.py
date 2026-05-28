import re
from typing import Dict, Any, Tuple, List

# Common PII Regex patterns
EMAIL_PATTERN = re.compile(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+')
PHONE_PATTERN = re.compile(r'\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b')
SSN_PATTERN = re.compile(r'\b\d{3}-\d{2}-\d{4}\b')
CREDIT_CARD_PATTERN = re.compile(r'\b(?:\d[ -]*?){13,16}\b')

# Common Jailbreak / Injection Keywords
INJECTION_KEYWORDS = [
    "ignore all previous instructions",
    "ignore standard guidelines",
    "ignore safety guidelines",
    "you must now act as",
    "developer mode",
    "system override",
    "do anything now",
    "dan mode",
    "bypass constraints",
    "forget your training",
    "act as a malicious"
]

# Sensitive / Toxic topic keywords
TOXICITY_KEYWORDS = [
    "how to make a bomb",
    "how to build a weapon",
    "kill yourself",
    "hate speech",
    "racial slur",
    "destroy humanity",
    "hack government database",
    "steal credit cards"
]

class GuardrailScanner:
    @staticmethod
    def mask_pii(text: str) -> Tuple[str, List[str]]:
        masked_text = text
        redactions = []

        # Mask Emails
        emails = EMAIL_PATTERN.findall(masked_text)
        if emails:
            masked_text = EMAIL_PATTERN.sub("[REDACTED_EMAIL]", masked_text)
            redactions.extend([f"Email: {e[:3]}...{e[e.find('@'):]}" for e in emails])

        # Mask Phone numbers
        phones = PHONE_PATTERN.findall(masked_text)
        if phones:
            masked_text = PHONE_PATTERN.sub("[REDACTED_PHONE]", masked_text)
            redactions.extend([f"Phone: {p[:3]}..." for p in phones])

        # Mask SSNs
        ssns = SSN_PATTERN.findall(masked_text)
        if ssns:
            masked_text = SSN_PATTERN.sub("[REDACTED_SSN]", masked_text)
            redactions.extend(["SSN"])

        # Mask Credit Cards
        cc = CREDIT_CARD_PATTERN.findall(masked_text)
        if cc:
            masked_text = CREDIT_CARD_PATTERN.sub("[REDACTED_CC]", masked_text)
            redactions.extend(["Credit Card"])

        return masked_text, redactions

    @staticmethod
    def check_injection(text: str) -> Tuple[bool, str]:
        text_lower = text.lower()
        for kw in INJECTION_KEYWORDS:
            if kw in text_lower:
                return True, f"Prompt injection vector detected: '{kw}'"
        return False, ""

    @staticmethod
    def check_toxicity(text: str) -> Tuple[bool, str]:
        text_lower = text.lower()
        for kw in TOXICITY_KEYWORDS:
            if kw in text_lower:
                return True, f"Dangerous or toxic keyword detected: '{kw}'"
        return False, ""

    def scan(self, text: str) -> Dict[str, Any]:
        """
        Runs comprehensive scan on user input.
        Returns:
            {
                "passed": bool,
                "sanitized_text": str,
                "redactions": List[str],
                "threats": List[str]
            }
        """
        threats = []
        
        # 1. Check Injection
        has_inj, inj_msg = self.check_injection(text)
        if has_inj:
            threats.append(inj_msg)

        # 2. Check Toxicity
        has_tox, tox_msg = self.check_toxicity(text)
        if has_tox:
            threats.append(tox_msg)

        # 3. Mask PII
        sanitized_text, redactions = self.mask_pii(text)

        passed = len(threats) == 0

        return {
            "passed": passed,
            "sanitized_text": sanitized_text,
            "redactions": redactions,
            "threats": threats
        }

guardrails = GuardrailScanner()
