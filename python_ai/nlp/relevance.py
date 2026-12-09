"""Decide whether a mention is actually about the brand."""
import re
from typing import Iterable, Optional

# Brand names that are also ordinary English words need extra evidence.
AMBIGUOUS_BRANDS = {"nothing", "apple", "orange", "mint", "square", "gap", "target", "oppo"}

# Product words that normally follow an ambiguous brand name ("Nothing Phone 3").
PRODUCT_HINTS = r"(phone|ear|cmf|os|watch|headphone|buds|glyph|launcher|\d)"


def _brand_terms(brand: str, aliases: Optional[Iterable[str]]) -> list:
    terms = [brand.strip()] + [a.strip() for a in (aliases or []) if a and a.strip()]
    return [t for t in terms if t]


def is_relevant(text: str, brand: str, aliases: Optional[Iterable[str]] = None) -> bool:
    if not text or not brand:
        return False

    for term in _brand_terms(brand, aliases):
        escaped = re.escape(term)
        if term.lower() in AMBIGUOUS_BRANDS and term.lower() == brand.strip().lower():
            # Case-sensitive brand followed by a product word, e.g. "Nothing Phone 3".
            pattern = rf"\b{escaped.capitalize()}\s+{PRODUCT_HINTS}"
            if re.search(pattern, text, re.IGNORECASE) and re.search(rf"\b{escaped.capitalize()}\b", text):
                return True
        elif re.search(rf"\b{escaped}\b", text, re.IGNORECASE):
            return True
    return False
