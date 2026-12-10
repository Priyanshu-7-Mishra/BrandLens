"""BrandLens AI service.

POST /analyze  -> returns the report JSON consumed by the JavaScript backend.
GET  /health   -> liveness probe.
"""
import hashlib
import os
from datetime import datetime, timezone
from typing import Dict, List

from flask import Flask, jsonify, request
from flask_cors import CORS

from ai.gemini_analyzer import analyze_post_with_gemini, analyze_posts_batch_with_gemini
from ai.summarizer import build_suggestions, classify_category
from nlp.aspects import extract_aspects
from nlp.relevance import is_relevant
from nlp.sentiment import analyze_sentiment, derive_rating

app = Flask(__name__)
app.json.sort_keys = False  # keep the key order of the contract
CORS(app)


def _iso_utc(value) -> str:
    """Normalise any date input to e.g. 2026-11-20T14:00:00.000Z."""
    if not value:
        return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    try:
        dt = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    dt = dt.astimezone(timezone.utc)
    return dt.strftime("%Y-%m-%dT%H:%M:%S.") + f"{dt.microsecond // 1000:03d}Z"


def _stable_id(mention: Dict) -> str:
    """24-character hex id (ObjectId-shaped), stable for the same source URL."""
    seed = mention.get("sourceUrl") or mention.get("title", "")
    return hashlib.sha1(seed.encode("utf-8")).hexdigest()[:24]


def _percentages(counts: Dict[str, int], total: int) -> Dict[str, int]:
    """Integer percentages that always sum to 100 (largest remainder method)."""
    if not total:
        return {k: 0 for k in counts}
    raw = {k: counts[k] * 100 / total for k in counts}
    floor = {k: int(v) for k, v in raw.items()}
    remainder = 100 - sum(floor.values())
    for k in sorted(raw, key=lambda k: raw[k] - floor[k], reverse=True)[:remainder]:
        floor[k] += 1
    return floor


def build_report(brand: str, mentions: List[Dict], aliases=None, competitors=None) -> Dict:
    reviews = []
    for m in mentions:
        title, content = (m.get("title") or "").strip(), (m.get("content") or "").strip()
        text = f"{title}. {content}"
        if not is_relevant(text, brand, aliases):
            continue

        raw_rating = m.get("rating")
        has_rating = raw_rating not in (None, "")
        label, compound = analyze_sentiment(text, float(raw_rating) if has_rating else None)
        rating = round(float(raw_rating), 1) if has_rating else derive_rating(compound)

        reviews.append({
            "id": m.get("id") or _stable_id(m),
            "title": title,
            "content": content,
            "source": m.get("source", "Unknown"),
            "sourceUrl": m.get("sourceUrl", ""),
            "rating": rating,
            "sentiment": label,
            "category": classify_category(text, label, brand, competitors),
            "aspects": extract_aspects(text),
            "publishedAt": _iso_utc(m.get("publishedAt")),
        })

    reviews.sort(key=lambda r: r["publishedAt"], reverse=True)
    total = len(reviews)
    counts = {k: sum(r["sentiment"] == k.capitalize() for r in reviews) for k in ("positive", "neutral", "negative")}

    return {
        "brand": brand,
        "rating": round(sum(r["rating"] for r in reviews) / total, 1) if total else 0,
        "sentiment": _percentages(counts, total),
        "totalMentions": total,
        "suggestions": build_suggestions(reviews),
        "reviews": reviews,
    }


@app.get("/health")
def health():
    return jsonify({"status": "ok"})


@app.post("/analyze")
def analyze():
    data = request.get_json(silent=True) or {}

    # Batch-post mode from Node.js backend (uses Gemini API in 1 call per chunk)
    if "posts" in data and isinstance(data["posts"], list):
        try:
            results = analyze_posts_batch_with_gemini(
                posts=data["posts"],
                company_name=data.get("companyName", ""),
                product_keyword=data.get("productKeyword", ""),
                product_description=data.get("productDescription", ""),
            )
            return jsonify({"results": results})
        except Exception as exc:
            return jsonify({"error": str(exc)}), 500

    # Single-post mode from Node.js backend (uses Gemini API)
    if "title" in data or "content" in data:
        try:
            result = analyze_post_with_gemini(
                title=data.get("title", ""),
                content=data.get("content", ""),
                company_name=data.get("companyName", ""),
                product_keyword=data.get("productKeyword", ""),
                product_description=data.get("productDescription", ""),
            )
            return jsonify(result)
        except Exception as exc:
            return jsonify({"error": str(exc)}), 500

    # Batch-report mode (existing NLP pipeline)
    brand = (data.get("brand") or "").strip()
    mentions = data.get("mentions")
    if not brand or not isinstance(mentions, list):
        return jsonify({"error": "Body must include 'brand' (string) and 'mentions' (array), or 'title'/'content'."}), 400
    return jsonify(build_report(brand, mentions, data.get("aliases"), data.get("competitors")))


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PYTHON_PORT", 8000)))
