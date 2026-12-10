const Parser = require('rss-parser');
const mockPosts = require('../data/mockPosts');
const { fetchFlipkartDatasetPosts } = require('./flipkartDataset');

const rssParser = new Parser();

async function fetchRedditPosts(query, sort = 'new', limit = 25) {
  try {
    const url = `https://old.reddit.com/search.json?q=${encodeURIComponent(query)}&sort=${sort}&limit=${limit}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    if (!res.ok) return [];

    const data = await res.json();
    const children = data?.data?.children || [];

    return children
      .map((item) => item.data)
      .filter((p) => p && p.title && p.permalink)
      .map((p) => ({
        title: p.title,
        content: p.selftext || p.title,
        source: 'Reddit',
        sourceUrl: `https://www.reddit.com${p.permalink}`,
        publishedAt: p.created_utc ? new Date(p.created_utc * 1000).toISOString() : new Date().toISOString(),
      }));
  } catch (err) {
    console.error('Reddit fetch error:', err.message);
    return [];
  }
}

async function fetchGoogleNewsRSS(query) {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;
    const feed = await rssParser.parseURL(url);

    return (feed.items || []).slice(0, 15).map((item) => ({
      title: item.title || 'Untitled News',
      content: item.contentSnippet || item.content || item.title || '',
      source: 'GoogleNews',
      sourceUrl: item.link,
      publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
    }));
  } catch (err) {
    console.error('Google News RSS error:', err.message);
    return [];
  }
}

async function fetchHackerNews(query) {
  try {
    const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=10`;
    const res = await fetch(url);
    if (!res.ok) return [];

    const data = await res.json();
    return (data.hits || [])
      .filter((hit) => hit.title)
      .map((hit) => ({
        title: hit.title,
        content: hit.story_text || hit.title,
        source: 'HackerNews',
        sourceUrl: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
        publishedAt: hit.created_at || new Date().toISOString(),
      }));
  } catch (err) {
    console.error('HackerNews fetch error:', err.message);
    return [];
  }
}

/**
 * Fetch public posts/reviews for a tracked product.
 * USE_MOCK=true  -> static mockPosts dataset
 * USE_MOCK=false -> live scraping from Reddit, Google News RSS, and Hacker News
 */
async function fetchPostsForProduct(tracker) {
  const useMock = process.env.USE_MOCK === 'true';

  if (useMock) {
    const keyword = tracker.productKeyword.toLowerCase();
    const company = tracker.companyName.toLowerCase();

    return mockPosts.filter((post) => {
      const text = `${post.title} ${post.content}`.toLowerCase();
      return text.includes(keyword) || text.includes(company);
    });
  }

  const query = [tracker.companyName, tracker.productKeyword].filter(Boolean).join(' ').trim();
  const reviewQuery = `${query} (review OR issue OR problem OR complaint OR quality)`;

  const flipkartPosts = fetchFlipkartDatasetPosts(query, 15);

  const [redditNew, redditReviews, newsPosts, newsReviews, hnPosts] = await Promise.all([
    fetchRedditPosts(query, 'new', 25),
    fetchRedditPosts(reviewQuery, 'relevance', 15),
    fetchGoogleNewsRSS(query),
    fetchGoogleNewsRSS(`${query} review`),
    fetchHackerNews(query),
  ]);

  const seen = new Set();
  return [...flipkartPosts, ...redditNew, ...redditReviews, ...newsPosts, ...newsReviews, ...hnPosts].filter((post) => {
    if (!post.sourceUrl || seen.has(post.sourceUrl)) return false;
    seen.add(post.sourceUrl);
    return true;
  });
}

module.exports = { fetchPostsForProduct };
