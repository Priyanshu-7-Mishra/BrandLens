const express = require('express');
const ProductTracker = require('../models/ProductTracker');
const Review = require('../models/Review');

const router = express.Router();

// DELETE /api/dev/reset - Clear all tracked products and saved reviews for easy re-testing
router.delete('/reset', async (req, res) => {
  try {
    const deletedReviews = await Review.deleteMany({});
    const deletedTrackers = await ProductTracker.deleteMany({});

    res.json({
      message: 'Database reset successful.',
      deletedTrackers: deletedTrackers.deletedCount,
      deletedReviews: deletedReviews.deletedCount,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
