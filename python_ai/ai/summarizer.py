"""Review categorisation and improvement-suggestion generation."""
import re
from typing import Dict, Iterable, List, Optional

CATEGORIES = ("Praise", "Bug / Issue", "Feature Request", "Competitor Comparison")

DEFAULT_COMPETITORS = [
    "oneplus", "nord", "samsung", "galaxy", "iphone", "apple", "pixel", "google",
    "xiaomi", "redmi", "poco", "realme", "oppo", "vivo", "motorola", "moto", "iqoo",
]

_COMPARISON = re.compile(r"\b(vs\.?|versus|compared? (to|with)|comparison|better than|worse than)\b", re.I)
_BUG = re.compile(
    r"\b(bug|bugs|drain\w*|heat\w*|overheat\w*|crash\w*|freez\w*|lag\w*|glitch\w*|broken|defect\w*|"
    r"not working|stopped working|issue|issues|problem|problems|delay\w*|delayed|late|frustrat\w*|"
    r"disappoint\w*|barely responded|no response|fix|faulty|poor)\b",
    re.I,
)
_FEATURE = re.compile(
    r"\b(wish|feature request|would love|would like to see|please add|should add|"
    r"need[s]? (a|an|more)|hope they add|add (a |an )?\w+|missing|lack[s]?|next (update|model))\b",
    re.I,
)


def _mentions_competitor(text: str, competitors: Iterable[str]) -> bool:
    return any(re.search(rf"\b{re.escape(c)}\b", text, re.I) for c in competitors)


def classify_category(
    text: str,
    sentiment: str,
    brand: str = "",
    competitors: Optional[Iterable[str]] = None,
) -> str:
    """Return Praise, Bug / Issue, Feature Request or Competitor Comparison."""
    text = text or ""
    comps = [c for c in (competitors or DEFAULT_COMPETITORS) if c.lower() != brand.lower()]

    if _COMPARISON.search(text) and _mentions_competitor(text, comps):
        return "Competitor Comparison"
    if _mentions_competitor(text, comps) and re.search(r"\b(charges|faster|slower|wins|beats)\b", text, re.I):
        return "Competitor Comparison"
    if _BUG.search(text) and sentiment != "Positive":
        return "Bug / Issue"
    if _BUG.search(text) and re.search(r"\b(bug|drain\w*|crash\w*|delayed)\b", text, re.I):
        return "Bug / Issue"
    if _FEATURE.search(text):
        return "Feature Request"
    return "Praise" if sentiment == "Positive" else "Bug / Issue" if sentiment == "Negative" else "Praise"


def build_suggestions(reviews: List[Dict], limit: int = 3) -> List[str]:
    """Titles of actionable reviews (bugs and feature requests), newest first, deduplicated."""
    actionable = [r for r in reviews if r["category"] in ("Bug / Issue", "Feature Request")]
    actionable.sort(key=lambda r: -_ts(r["publishedAt"]))
    seen, out = set(), []
    for r in actionable:
        key = r["title"].strip().lower()
        if key not in seen:
            seen.add(key)
            out.append(r["title"])
    return out[:limit]


def _ts(value: str) -> float:
    from datetime import datetime

    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).timestamp()
    except Exception:
        return 0.0
