const express = require('express');
const ProductTracker = require('../models/ProductTracker');
const Review = require('../models/Review');
const { fetchPostsForProduct } = require('../services/fetcher');
const { analyzePost } = require('../services/analyzer');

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

      for (const post of posts) {
        const analysis = analyzePost(post, tracker);

        if (!analysis.isRelevant) {
          irrelevantFiltered += 1;
          continue;
        }

        const exists = await Review.exists({
          trackerId: tracker._id,
          sourceUrl: post.sourceUrl,
        });

        if (exists) {
          duplicatesSkipped += 1;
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
