const express = require('express');
const mongoose = require('mongoose');
const ProductTracker = require('../models/ProductTracker');
const Review = require('../models/Review');

const router = express.Router();

// GET /api/reports/summary/:trackerId - Product Review Summary Report via MongoDB Aggregation
router.get('/summary/:trackerId', async (req, res) => {
  try {
    const { trackerId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(trackerId)) {
      return res.status(400).json({ error: 'Invalid trackerId format.' });
    }

    const tracker = await ProductTracker.findById(trackerId);
    if (!tracker) {
      return res.status(404).json({ error: 'Product tracker not found.' });
    }

    const objectId = new mongoose.Types.ObjectId(trackerId);

    const [stats] = await Review.aggregate([
      { $match: { trackerId: objectId } },
      {
        $group: {
          _id: '$trackerId',
          totalReviews: { $sum: 1 },
          averageRating: { $avg: '$derivedRating' },
          positiveCount: {
            $sum: { $cond: [{ $eq: ['$sentimentLabel', 'Positive'] }, 1, 0] },
          },
          neutralCount: {
            $sum: { $cond: [{ $eq: ['$sentimentLabel', 'Neutral'] }, 1, 0] },
          },
          negativeCount: {
            $sum: { $cond: [{ $eq: ['$sentimentLabel', 'Negative'] }, 1, 0] },
          },
        },
      },
    ]);

    if (!stats) {
      return res.json({
        product: tracker,
        totalReviews: 0,
        averageRating: 0,
        sentimentBreakdown: {
          positive: { count: 0, percentage: 0 },
          neutral: { count: 0, percentage: 0 },
          negative: { count: 0, percentage: 0 },
        },
        topPraisedAspects: [],
        topComplainedAspects: [],
        categoryBreakdown: {},
      });
    }

    const total = stats.totalReviews;
    const pct = (count) => Number(((count / total) * 100).toFixed(1));

    // Aspect aggregation: prefer explicit per-post praisedAspects/complainedAspects,
    // falling back to sentiment-based grouping for legacy reviews.
    const reviewsForAspects = await Review.find(
      { trackerId: objectId },
      { aspects: 1, praisedAspects: 1, complainedAspects: 1, sentimentLabel: 1, feedbackCategory: 1 }
    ).lean();

    const praisedCounts = new Map();
    const complainedCounts = new Map();
    const bump = (map, list) => {
      for (const a of list || []) {
        map.set(a, (map.get(a) || 0) + 1);
      }
    };

    for (const r of reviewsForAspects) {
      const hasSplit =
        (r.praisedAspects && r.praisedAspects.length > 0) ||
        (r.complainedAspects && r.complainedAspects.length > 0);
      if (hasSplit) {
        bump(praisedCounts, r.praisedAspects);
        bump(complainedCounts, r.complainedAspects);
      } else if (r.sentimentLabel === 'Negative' || r.feedbackCategory === 'Bug / Issue') {
        bump(complainedCounts, r.aspects);
      } else if (r.sentimentLabel === 'Positive') {
        bump(praisedCounts, r.aspects);
      }
    }

    const toSortedList = (map) =>
      Array.from(map.entries())
        .map(([aspect, count]) => ({ aspect, count }))
        .sort((a, b) => b.count - a.count);

    const topPraisedAspects = toSortedList(praisedCounts);
    const topComplainedAspects = toSortedList(complainedCounts);

    // Category breakdown
    const categoryAgg = await Review.aggregate([
      { $match: { trackerId: objectId } },
      { $group: { _id: '$feedbackCategory', count: { $sum: 1 } } },
    ]);

    const categoryBreakdown = {};
    for (const item of categoryAgg) {
      categoryBreakdown[item._id] = item.count;
    }

    res.json({
      product: {
        id: tracker._id,
        companyName: tracker.companyName,
        productKeyword: tracker.productKeyword,
        type: tracker.type,
      },
      totalReviews: total,
      averageRating: Number(stats.averageRating.toFixed(2)),
      sentimentBreakdown: {
        positive: { count: stats.positiveCount, percentage: pct(stats.positiveCount) },
        neutral: { count: stats.neutralCount, percentage: pct(stats.neutralCount) },
        negative: { count: stats.negativeCount, percentage: pct(stats.negativeCount) },
      },
      topPraisedAspects,
      topComplainedAspects,
      categoryBreakdown,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/reports/reviews/:trackerId - Filtered Reviews Feed (?sentiment=, ?category=, ?aspect=)
router.get('/reviews/:trackerId', async (req, res) => {
  try {
    const { trackerId } = req.params;
    const { sentiment, category, aspect } = req.query;

    if (!mongoose.Types.ObjectId.isValid(trackerId)) {
      return res.status(400).json({ error: 'Invalid trackerId format.' });
    }

    const query = { trackerId };
    if (sentiment) query.sentimentLabel = sentiment;
    if (category) query.feedbackCategory = category;
    if (aspect) query.aspects = aspect.toLowerCase();

    const reviews = await Review.find(query).sort({ publishedAt: -1 });
    res.json({ count: reviews.length, reviews });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/reports/compare - Compare own_product vs competitor_product
router.get('/compare', async (req, res) => {
  try {
    const comparison = await ProductTracker.aggregate([
      {
        $lookup: {
          from: 'reviews',
          localField: '_id',
          foreignField: 'trackerId',
          as: 'reviews',
        },
      },
      {
        $project: {
          companyName: 1,
          productKeyword: 1,
          type: 1,
          totalReviews: { $size: '$reviews' },
          averageRating: {
            $cond: [
              { $gt: [{ $size: '$reviews' }, 0] },
              { $round: [{ $avg: '$reviews.derivedRating' }, 2] },
              0,
            ],
          },
          positiveCount: {
            $size: {
              $filter: {
                input: '$reviews',
                as: 'r',
                cond: { $eq: ['$$r.sentimentLabel', 'Positive'] },
              },
            },
          },
          neutralCount: {
            $size: {
              $filter: {
                input: '$reviews',
                as: 'r',
                cond: { $eq: ['$$r.sentimentLabel', 'Neutral'] },
              },
            },
          },
          negativeCount: {
            $size: {
              $filter: {
                input: '$reviews',
                as: 'r',
                cond: { $eq: ['$$r.sentimentLabel', 'Negative'] },
              },
            },
          },
        },
      },
      { $sort: { type: 1, averageRating: -1 } },
    ]);

    const ownProducts = comparison.filter((p) => p.type === 'own_product');
    const competitorProducts = comparison.filter((p) => p.type === 'competitor_product');

    res.json({
      ownProducts,
      competitorProducts,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/reports/frontend/:trackerId - Formatted payload for frontend consumption
router.get('/frontend/:trackerId', async (req, res) => {
  try {
    const { trackerId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(trackerId)) {
      return res.status(400).json({ error: 'Invalid trackerId format.' });
    }

    const tracker = await ProductTracker.findById(trackerId);
    if (!tracker) {
      return res.status(404).json({ error: 'Product tracker not found.' });
    }

    const reviews = await Review.find({ trackerId }).sort({ publishedAt: -1 });
    const totalMentions = reviews.length;

    if (totalMentions === 0) {
      return res.json({
        brand: tracker.companyName,
        rating: 0,
        sentiment: { positive: 0, neutral: 0, negative: 0 },
        totalMentions: 0,
        suggestions: [],
        reviews: [],
      });
    }

    let ratingSum = 0;
    let positiveCount = 0;
    let neutralCount = 0;
    let negativeCount = 0;
    const suggestions = [];

    for (const r of reviews) {
      ratingSum += r.derivedRating;
      if (r.sentimentLabel === 'Positive') positiveCount += 1;
      else if (r.sentimentLabel === 'Negative') negativeCount += 1;
      else neutralCount += 1;

      if (r.feedbackCategory === 'Feature Request' || r.feedbackCategory === 'Bug / Issue') {
        suggestions.push(r.title);
      }
    }

    const pct = (count) => Math.round((count / totalMentions) * 100);

    res.json({
      brand: tracker.companyName,
      rating: Number((ratingSum / totalMentions).toFixed(1)),
      sentiment: {
        positive: pct(positiveCount),
        neutral: pct(neutralCount),
        negative: pct(negativeCount),
      },
      totalMentions,
      suggestions,
      reviews: reviews.map((r) => ({
        id: r._id,
        title: r.title,
        content: r.content,
        source: r.source,
        sourceUrl: r.sourceUrl,
        rating: r.derivedRating,
        sentiment: r.sentimentLabel,
        category: r.feedbackCategory,
        aspects: r.aspects,
        publishedAt: r.publishedAt,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
