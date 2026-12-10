const express = require('express');
const ProductTracker = require('../models/ProductTracker');

const router = express.Router();

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * POST /api/analyze
 * Single-call endpoint for single-input UIs:
 * accepts { query } (or { companyName, productKeyword, productDescription, type }),
 * finds/creates the tracker, runs scan, and returns summary + reviews.
 */
router.post('/', async (req, res) => {
  try {
    const { query, companyName, productKeyword, productDescription, type } = req.body || {};
    const resolvedKeyword = (productKeyword || query || '').trim();
    const resolvedCompany = (companyName || '').trim();

    if (!resolvedKeyword) {
      return res.status(400).json({ error: 'query (or productKeyword) is required.' });
    }

    let tracker = await ProductTracker.findOne({
      companyName: new RegExp(`^${escapeRegex(resolvedCompany)}$`, 'i'),
      productKeyword: new RegExp(`^${escapeRegex(resolvedKeyword)}$`, 'i'),
    });

    if (!tracker) {
      tracker = await ProductTracker.create({
        companyName: resolvedCompany,
        productKeyword: resolvedKeyword,
        productDescription: (productDescription || '').trim(),
        type: type || 'own_product',
      });
    }

    const baseUrl = `http://127.0.0.1:${process.env.PORT || 5000}`;

    const scanRes = await fetch(`${baseUrl}/api/scan?trackerId=${tracker._id}`, {
      method: 'POST',
    });
    const scanData = await scanRes.json();
    if (!scanRes.ok) {
      return res.status(scanRes.status).json(scanData);
    }

    const [summaryRes, reviewsRes] = await Promise.all([
      fetch(`${baseUrl}/api/reports/summary/${tracker._id}`),
      fetch(`${baseUrl}/api/reports/reviews/${tracker._id}`),
    ]);

    const [summary, reviewsData] = await Promise.all([summaryRes.json(), reviewsRes.json()]);

    res.json({
      trackerId: tracker._id,
      scan: scanData,
      summary,
      reviews: reviewsData.reviews || [],
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
