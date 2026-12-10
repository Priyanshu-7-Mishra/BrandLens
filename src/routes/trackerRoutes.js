const express = require('express');
const ProductTracker = require('../models/ProductTracker');
const Review = require('../models/Review');

const router = express.Router();

// POST /api/trackers - Create a new product tracker
router.post('/', async (req, res) => {
  try {
    const { companyName, productKeyword, productDescription, type, query } = req.body;
    const resolvedKeyword = (productKeyword || query || '').trim();

    if (!resolvedKeyword) {
      return res.status(400).json({
        error: 'productKeyword (or query) is required.',
      });
    }

    const tracker = await ProductTracker.create({
      companyName: (companyName || '').trim(),
      productKeyword: resolvedKeyword,
      productDescription: (productDescription || '').trim(),
      type: type || 'own_product',
    });

    res.status(201).json(tracker);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/trackers - Get all product trackers
router.get('/', async (req, res) => {
  try {
    const trackers = await ProductTracker.find().sort({ createdAt: -1 });
    res.json(trackers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/trackers/:id - Delete a tracker and its reviews
router.delete('/:id', async (req, res) => {
  try {
    const tracker = await ProductTracker.findByIdAndDelete(req.params.id);
    if (!tracker) {
      return res.status(404).json({ error: 'Product tracker not found.' });
    }

    await Review.deleteMany({ trackerId: tracker._id });
    res.json({ message: 'Product tracker and its reviews deleted.', id: tracker._id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
