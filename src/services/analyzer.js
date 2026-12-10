const POSITIVE_WORDS = [
  'awesome', 'clean', 'smooth', 'great', 'love', 'best', 'fast', 'sturdy',
  'insane', 'premium', 'snappy', 'solid', 'useful', 'favorite', 'punchy',
  'clear', 'comfortable', 'wins', 'rock', 'super', 'good',
];

const NEGATIVE_WORDS = [
  'drain', 'heats', 'bug', 'disappointed', 'delayed', 'frustrating', 'stopped',
  'disconnecting', 'poor', 'issue', 'struggles', 'noisy', 'bloatware', 'barely',
  'slow', 'bad', 'worst', 'problem', 'lag',
];

const NOISE_INDICATORS = [
  'back cover', 'tempered glass', 'accessory store', '50% off', 'rental',
  'yacht', 'mechanical keyboard',
];

const ASPECT_KEYWORDS = {
  battery: ['battery', 'charging', 'charge'],
  price: ['price', 'value', 'budget', 'cheap', 'expensive'],
  ui: ['ui', 'os', 'software', 'bloatware', 'haptic', 'notification'],
  camera: ['camera', 'night mode', 'photos'],
  delivery: ['delivery', 'delivered', 'shipping'],
  support: ['support', 'ticket', 'replacement', 'warranty'],
  sound: ['sound', 'bass', 'mic', 'anc', 'noise cancellation', 'earbud', 'audio'],
  build: ['build', 'design', 'glyph', 'metal', 'aluminum', 'display'],
  fit: ['fit', 'fitting', 'size', 'sizing', 'tight', 'loose', 'waist', 'length'],
  fabric: ['fabric', 'denim', 'cotton', 'material', 'cloth', 'stitching'],
  quality: ['quality', 'durable', 'durability'],
  comfort: ['comfort', 'comfortable', 'soft', 'breathable', 'stretch'],
};

function hasWholeTerm(text, term) {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
}

function fallbackAnalyze(post, tracker) {
  const text = `${post.title} ${post.content}`.toLowerCase();
  const keyword = tracker.productKeyword.toLowerCase();
  const company = tracker.companyName.toLowerCase();

  const isNoise = NOISE_INDICATORS.some((phrase) => text.includes(phrase));
  const isRelevant = (text.includes(keyword) || text.includes(company)) && !isNoise;

  if (!isRelevant) {
    return { isRelevant: false };
  }

  let score = 0;
  for (const word of POSITIVE_WORDS) {
    if (text.includes(word)) score += 1;
  }
  for (const word of NEGATIVE_WORDS) {
    if (text.includes(word)) score -= 1;
  }
  const sentimentScore = Math.max(-5, Math.min(5, score));

  let sentimentLabel = 'Neutral';
  if (sentimentScore >= 1) sentimentLabel = 'Positive';
  else if (sentimentScore <= -1) sentimentLabel = 'Negative';

  const derivedRating = Math.min(5, Math.max(1, Number((3 + sentimentScore * 0.4).toFixed(1))));

  let feedbackCategory = 'General';
  if (/\b(vs|compared|comparison)\b/.test(text)) {
    feedbackCategory = 'Competitor Comparison';
  } else if (/(bug|drain|heats|stopped|disconnecting|issue|delayed|struggles)/.test(text)) {
    feedbackCategory = 'Bug / Issue';
  } else if (/(wish|feature request|should add|would add|hope.*add|should improve)/.test(text)) {
    feedbackCategory = 'Feature Request';
  } else if (sentimentLabel === 'Positive') {
    feedbackCategory = 'Praise';
  }

  const aspects = [];
  for (const [aspect, terms] of Object.entries(ASPECT_KEYWORDS)) {
    if (terms.some((term) => hasWholeTerm(text, term))) {
      aspects.push(aspect);
    }
  }

  return {
    isRelevant: true,
    sentimentScore,
    sentimentLabel,
    derivedRating,
    feedbackCategory,
    aspects,
  };
}

/**
 * Send scraped post to Python NLP microservice (NLP_SERVICE_URL).
 * Falls back to lightweight local analyzer only if USE_NLP_FALLBACK=true and Python service is offline.
 */
async function analyzePost(post, tracker) {
  const nlpUrl = process.env.NLP_SERVICE_URL;

  if (nlpUrl) {
    try {
      const res = await fetch(nlpUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: post.title,
          content: post.content,
          companyName: tracker.companyName,
          productKeyword: tracker.productKeyword,
          productDescription: tracker.productDescription,
        }),
      });

      if (res.ok) {
        return await res.json();
      }
      const errBody = await res.text().catch(() => '');
      console.warn(`Python NLP service returned ${res.status}: ${errBody}`);
      if (process.env.USE_NLP_FALLBACK !== 'true') {
        throw new Error(`Python NLP service returned ${res.status}`);
      }
    } catch (err) {
      if (process.env.USE_NLP_FALLBACK !== 'true') {
        throw new Error(`Python NLP service unreachable at ${nlpUrl}: ${err.message}`);
      }
    }
  }

  return fallbackAnalyze(post, tracker);
}

/**
 * Analyze an array of posts in chunks via Python NLP microservice (Gemini batch).
 * Prevents hitting Gemini free-tier per-minute request limits.
 */
async function analyzePostsBatch(posts, tracker, chunkSize = 15) {
  if (!posts.length) return [];

  const nlpUrl = process.env.NLP_SERVICE_URL;
  const results = [];

  for (let i = 0; i < posts.length; i += chunkSize) {
    const chunk = posts.slice(i, i + chunkSize);
    let analyzed = null;

    if (nlpUrl) {
      try {
        const res = await fetch(nlpUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            posts: chunk.map((p) => ({ title: p.title, content: p.content })),
            companyName: tracker.companyName,
            productKeyword: tracker.productKeyword,
            productDescription: tracker.productDescription,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.results)) {
            analyzed = data.results;
          }
        } else {
          const errBody = await res.text().catch(() => '');
          console.warn(`Python NLP batch returned ${res.status}: ${errBody}`);
          if (process.env.USE_NLP_FALLBACK !== 'true') {
            throw new Error(`Python NLP service returned ${res.status}`);
          }
        }
      } catch (err) {
        if (process.env.USE_NLP_FALLBACK !== 'true') {
          throw new Error(`Python NLP service unreachable at ${nlpUrl}: ${err.message}`);
        }
        console.warn(`Python NLP batch error, using fallback: ${err.message}`);
      }
    }

    if (analyzed) {
      results.push(...analyzed);
    } else {
      results.push(...chunk.map((p) => fallbackAnalyze(p, tracker)));
    }
  }

  return results;
}

module.exports = { analyzePost, analyzePostsBatch };
