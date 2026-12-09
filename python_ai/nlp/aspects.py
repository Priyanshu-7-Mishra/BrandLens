"""Aspect extraction using whole-word / phrase matching (avoids substring false positives)."""
import re
from typing import List

ASPECT_PATTERNS = {
    "battery": r"\b(battery|batteries|charg\w*|drain\w*|power ?bank|mah)\b",
    "price": r"\b(price|priced|pricing|budget|value|afford\w*|cheap\w*|costly|expensive|worth)\b",
    "ui": r"\b(ui|ux|os|interface|software|update[sd]?|patch|bloatware|animations?|smooth\w*|fluid\w*|glyph\w*)\b",
    "build": r"\b(build|design|quality|premium|transparent|chassis|material[s]?|durab\w*)\b",
    "camera": r"\b(camera|cameras|photos?|lens|lenses|night mode|selfie|video quality)\b",
    "display": r"\b(display|screen|amoled|oled|brightness|refresh rate)\b",
    "performance": r"\b(performance|processor|chipset|lag\w*|gaming|fps|speed|snapdragon|dimensity)\b",
    "delivery": r"\b(deliver\w*|shipping|shipment|courier|packag\w*|arriv\w*)\b",
    "support": r"\b(customer (support|service|care)|support (team|ticket|staff)|service cent(er|re)|tickets?|warranty|refund)\b",
}

_COMPILED = {name: re.compile(p, re.IGNORECASE) for name, p in ASPECT_PATTERNS.items()}


def extract_aspects(text: str) -> List[str]:
    """Return aspects mentioned in the text, as lowercase strings, in a stable order."""
    text = text or ""
    return [name for name, rx in _COMPILED.items() if rx.search(text)]
