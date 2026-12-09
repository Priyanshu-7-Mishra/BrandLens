const mockPosts = require('../data/mockPosts');

/**
 * Fetch public posts/reviews for a tracked product.
 * Phase 1 uses static mock data when USE_MOCK=true.
 * Live RSS/Reddit/API fetchers can be plugged into the else branch later.
 */
async function fetchPostsForProduct(tracker) {
  const useMock = process.env.USE_MOCK !== 'false';

  if (useMock) {
    const keyword = tracker.productKeyword.toLowerCase();
    const company = tracker.companyName.toLowerCase();

    return mockPosts.filter((post) => {
      const text = `${post.title} ${post.content}`.toLowerCase();
      return text.includes(keyword) || text.includes(company);
    });
  }

  // Future Phase 2: Live Reddit / RSS / Forum scraping
  throw new Error('Live fetching is not implemented yet. Set USE_MOCK=true.');
}

module.exports = { fetchPostsForProduct };
