"""Gemini API analyzer for any product domain (clothing, electronics, SaaS, etc.)."""
import json
import os
import time
from pathlib import Path
from typing import Dict, List

from dotenv import load_dotenv
from google import genai

# Load GEMINI_API_KEY from project root .env
load_dotenv(Path(__file__).resolve().parents[2] / ".env")

_MODEL = "gemini-3.5-flash-lite"
_FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite"]


def _normalize_result(result: Dict) -> Dict:
    praised = [str(a).lower() for a in (result.get("praisedAspects") or [])][:5]
    complained = [str(a).lower() for a in (result.get("complainedAspects") or [])][:5]
    raw_aspects = [str(a).lower() for a in (result.get("aspects") or [])]
    merged = list(dict.fromkeys(praised + complained + raw_aspects))[:5]
    return {
        "isRelevant": bool(result.get("isRelevant", True)),
        "sentimentScore": float(result.get("sentimentScore", 0)),
        "sentimentLabel": result.get("sentimentLabel", "Neutral"),
        "derivedRating": float(result.get("derivedRating", 3.0)),
        "feedbackCategory": result.get("feedbackCategory", "General"),
        "aspects": merged,
        "praisedAspects": praised,
        "complainedAspects": complained,
    }


def _generate_with_retry(prompt: str, max_retries: int = 3) -> str:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is not set in .env")

    client = genai.Client(api_key=api_key)
    last_exc = None
    for model_name in _FALLBACK_MODELS:
        for attempt in range(max_retries):
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config={"response_mime_type": "application/json"},
                )
                return response.text
            except Exception as exc:
                last_exc = exc
                msg = str(exc)
                if "429" in msg or "RESOURCE_EXHAUSTED" in msg:
                    if attempt < max_retries - 1:
                        time.sleep(15 * (attempt + 1))
                        continue
                elif "503" in msg or "UNAVAILABLE" in msg:
                    if attempt < max_retries - 1:
                        time.sleep(2 * (attempt + 1))
                        continue
                    break  # try fallback model
                elif "404" in msg or "NOT_FOUND" in msg:
                    break  # try fallback model
                else:
                    raise
    raise last_exc


def analyze_post_with_gemini(
    title: str,
    content: str,
    company_name: str,
    product_keyword: str,
    product_description: str,
) -> Dict:
    prompt = f"""You are a product review & brand intelligence analyzer.
Analyze the following public post for the target product:
- Company: {company_name}
- Product: {product_keyword}
- Product Description: {product_description}

Post Title: {title}
Post Content: {content}

Return ONLY a valid JSON object with these exact keys:
{{
  "isRelevant": boolean (true ONLY if the post is a genuine product review, user opinion, or product discussion about this item; false for corporate/business news like store openings, revenue/sales reports, spam, or unrelated posts),
  "sentimentScore": number (from -5.0 to +5.0),
  "sentimentLabel": "Positive" | "Neutral" | "Negative",
  "derivedRating": number (from 1.0 to 5.0, 1 decimal place),
  "feedbackCategory": "Praise" | "Bug / Issue" | "Feature Request" | "Competitor Comparison" | "General",
  "praisedAspects": array of 0 to 5 short lowercase aspect strings specifically praised or liked in this post,
  "complainedAspects": array of 0 to 5 short lowercase aspect strings specifically criticized, complained about, or noted as a drawback/issue in this post,
  "aspects": array of 1 to 5 short lowercase aspect strings relevant to this product's domain (e.g. ["fit", "fabric", "price"] for clothing, or ["battery", "camera", "ui"] for electronics)
}}"""

    result = json.loads(_generate_with_retry(prompt))
    return _normalize_result(result)


def analyze_posts_batch_with_gemini(
    posts: List[Dict],
    company_name: str,
    product_keyword: str,
    product_description: str,
) -> List[Dict]:
    if not posts:
        return []

    items = [
        {"index": i, "title": p.get("title", ""), "content": (p.get("content") or "")[:600]}
        for i, p in enumerate(posts)
    ]

    prompt = f"""You are a product review & brand intelligence analyzer.
Analyze each public post below for the target product:
- Company: {company_name}
- Product: {product_keyword}
- Product Description: {product_description}

Posts (JSON array):
{json.dumps(items, ensure_ascii=False)}

Return ONLY a valid JSON array of {len(items)} objects in the EXACT same order, each with these exact keys:
{{
  "isRelevant": boolean (true ONLY if the post is a genuine product review, user opinion, or product discussion about this exact product/type; false for corporate/business news, store openings, sales reports, unrelated products, or spam),
  "sentimentScore": number (from -5.0 to +5.0),
  "sentimentLabel": "Positive" | "Neutral" | "Negative",
  "derivedRating": number (from 1.0 to 5.0, 1 decimal place),
  "feedbackCategory": "Praise" | "Bug / Issue" | "Feature Request" | "Competitor Comparison" | "General",
  "praisedAspects": array of 0 to 5 short lowercase aspect strings specifically praised or liked in this post,
  "complainedAspects": array of 0 to 5 short lowercase aspect strings specifically criticized, complained about, or noted as a drawback/issue/limitation in this post,
  "aspects": array of 1 to 5 short lowercase aspect strings relevant to this product's domain (e.g. ["fit", "fabric", "price"] for clothing, ["comfort", "sizing", "sole"] for shoes, ["battery", "camera", "ui"] for electronics)
}}"""

    raw = json.loads(_generate_with_retry(prompt))
    if not isinstance(raw, list):
        raise ValueError("Gemini batch response was not a JSON array")

    normalized = [_normalize_result(item) for item in raw[: len(posts)]]
    while len(normalized) < len(posts):
        normalized.append(_normalize_result({"isRelevant": False}))
    return normalized
