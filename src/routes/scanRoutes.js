const express = require('express');
const ProductTracker = require('../models/ProductTracker');
const Review = require('../models/Review');
const { fetchPostsForProduct } = require('../services/fetcher');
const { analyzePostsBatch } = require('../services/analyzer');

const router = express.Router();

// POST /api/scan - Scan all tracked products (or a specific trackerId) and save valid reviews
router.post('/', async (req, res) => {
  try {
    const filter = req.query.trackerId ? { _id: req.query.trackerId } : {};
    const trackers = await ProductTracker.find(filter);

    if (trackers.length === 0) {
      return res.status(404).json({ error: 'No product trackers found to scan.' });
    }

    let newlyAdded = 0;
    let duplicatesSkipped = 0;
    let irrelevantFiltered = 0;

    for (const tracker of trackers) {
      const posts = await fetchPostsForProduct(tracker);
      if (posts.length === 0) continue;

      const existingUrls = new Set(
        (
          await Review.find(
            { trackerId: tracker._id, sourceUrl: { $in: posts.map((p) => p.sourceUrl) } },
            { sourceUrl: 1 }
          ).lean()
        ).map((r) => r.sourceUrl)
      );

      const newPosts = posts.filter((p) => {
        if (existingUrls.has(p.sourceUrl)) {
          duplicatesSkipped += 1;
          return false;
        }
        return true;
      });

      if (newPosts.length === 0) continue;

      const analyses = await analyzePostsBatch(newPosts, tracker);

      for (let i = 0; i < newPosts.length; i += 1) {
        const post = newPosts[i];
        const analysis = analyses[i];

        if (!analysis || !analysis.isRelevant) {
          irrelevantFiltered += 1;
          continue;
        }

        await Review.create({
          trackerId: tracker._id,
          title: post.title,
          content: post.content,
          source: post.source,
          sourceUrl: post.sourceUrl,
          publishedAt: post.publishedAt,
          sentimentScore: analysis.sentimentScore,
          sentimentLabel: analysis.sentimentLabel,
          derivedRating: analysis.derivedRating,
          feedbackCategory: analysis.feedbackCategory,
          aspects: analysis.aspects,
          praisedAspects: analysis.praisedAspects || [],
          complainedAspects: analysis.complainedAspects || [],
        });

        newlyAdded += 1;
      }
    }

    res.json({
      message: 'Scan completed successfully.',
      scannedTrackers: trackers.length,
      newlyAdded,
      duplicatesSkipped,
      irrelevantFiltered,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
