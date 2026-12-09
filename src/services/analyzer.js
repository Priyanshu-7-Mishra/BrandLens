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
  price: ['price', 'value', 'budget', 'cheap'],
  ui: ['ui', 'os', 'software', 'bloatware', 'haptic', 'notification'],
  camera: ['camera', 'night mode', 'photos'],
  delivery: ['delivery', 'delivered'],
  support: ['support', 'ticket', 'replacement'],
  sound: ['sound', 'bass', 'mic', 'anc', 'noise cancellation', 'earbud'],
  build: ['build', 'design', 'glyph', 'metal', 'aluminum', 'display'],
};

/**
 * Analyze a raw post against a tracked product's keyword and description.
 */
function analyzePost(post, tracker) {
  const text = `${post.title} ${post.content}`.toLowerCase();
  const keyword = tracker.productKeyword.toLowerCase();
  const descWords = tracker.productDescription
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 3);

  // 1. Relevance check: must mention productKeyword and not be obvious promo/unrelated noise
  const hasKeyword = text.includes(keyword);
  const isNoise = NOISE_INDICATORS.some((phrase) => text.includes(phrase));
  const hasContextMatch = descWords.some((word) => text.includes(word));
  const isRelevant = hasKeyword && !isNoise && (hasContextMatch || text.includes(tracker.companyName.toLowerCase()));

  if (!isRelevant) {
    return { isRelevant: false };
  }

  // 2. Sentiment score (-5 to +5)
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

  // 3. Derived rating (1.0 to 5.0)
  const derivedRating = Math.min(5, Math.max(1, Number((3 + sentimentScore * 0.4).toFixed(1))));

  // 4. Feedback category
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

  // 5. Aspect detection
  const aspects = [];
  for (const [aspect, terms] of Object.entries(ASPECT_KEYWORDS)) {
    if (terms.some((term) => text.includes(term))) {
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

module.exports = { analyzePost };
