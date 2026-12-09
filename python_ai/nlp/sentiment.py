"""Sentiment classification (VADER, rule based, no model download required)."""
from typing import Optional, Tuple

from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

_analyzer = SentimentIntensityAnalyzer()

# Domain terms VADER does not weigh correctly for device reviews.
_analyzer.lexicon.update({
    "drain": -2.0, "drains": -2.0, "drained": -2.0, "draining": -2.0,
    "heats": -1.8, "heating": -1.5, "overheating": -2.5, "overheats": -2.5,
    "bug": -2.0, "bugs": -2.0, "buggy": -2.2, "glitch": -1.8, "glitches": -1.8,
    "lag": -1.5, "laggy": -2.0, "crash": -2.5, "crashes": -2.5, "freezes": -2.0,
    "delayed": -1.8, "delay": -1.5, "faulty": -2.5, "unresponsive": -2.0,
})

POSITIVE_THRESHOLD = 0.05
NEGATIVE_THRESHOLD = -0.05


def analyze_sentiment(text: str, rating: Optional[float] = None) -> Tuple[str, float]:
    """Return (label, compound) where label is Positive, Neutral or Negative.

    A supplied star rating of 2.5 or below is treated as a negative signal.
    """
    compound = _analyzer.polarity_scores(text or "")["compound"]
    if rating is not None and rating <= 2.5:
        return "Negative", min(compound, NEGATIVE_THRESHOLD)
    if compound >= POSITIVE_THRESHOLD:
        return "Positive", compound
    if compound <= NEGATIVE_THRESHOLD:
        return "Negative", compound
    return "Neutral", compound


def derive_rating(compound: float) -> float:
    """Map a compound score in [-1, 1] to a 1.0 - 5.0 rating (used when none is supplied)."""
    return round(1 + 4 * (compound + 1) / 2, 1)
