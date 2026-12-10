const fs = require('fs');
const path = require('path');

const CSV_PATH = path.join(__dirname, '..', 'data', 'flipkart_reviews.csv');

let productIndex = null;

/**
 * Minimal RFC-4180 CSV parser that handles quoted fields, commas, and newlines inside quotes.
 */
function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch !== '\r') {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function cleanAscii(str) {
  return String(str || '')
    .replace(/[^\x20-\x7E]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function loadIndex() {
  if (productIndex) return productIndex;

  productIndex = new Map();
  if (!fs.existsSync(CSV_PATH)) {
    return productIndex;
  }

  const raw = fs.readFileSync(CSV_PATH, 'utf8');
  const rows = parseCsvRows(raw);
  if (rows.length < 2) return productIndex;

  const headers = rows[0].map((h) => h.trim());
  const idxName = headers.indexOf('product_name');
  const idxPrice = headers.indexOf('product_price');
  const idxRate = headers.indexOf('Rate');
  const idxReview = headers.indexOf('Review');
  const idxSummary = headers.indexOf('Summary');
  const idxSentiment = headers.indexOf('Sentiment');

  for (let i = 1; i < rows.length; i += 1) {
    const cols = rows[i];
    const productName = cleanAscii(cols[idxName]);
    const rawSummary = cleanAscii(cols[idxSummary]);
    const rawTitle = cleanAscii(cols[idxReview]);
    const summary = rawSummary.toLowerCase() === 'nan' ? '' : rawSummary;
    const reviewTitle = rawTitle.toLowerCase() === 'nan' ? '' : rawTitle;
    if (!productName || (!summary && !reviewTitle)) continue;

    const key = productName.toLowerCase();
    if (!productIndex.has(key)) {
      productIndex.set(key, []);
    }

    productIndex.get(key).push({
      rowId: i,
      productName,
      price: (cols[idxPrice] || '').trim(),
      rate: (cols[idxRate] || '').trim(),
      title: reviewTitle || productName,
      summary,
      sentiment: (cols[idxSentiment] || '').trim().toLowerCase(),
    });
  }

  return productIndex;
}

/**
 * Fetch a balanced sample of matching Flipkart dataset reviews for a search query.
 */
function fetchFlipkartDatasetPosts(query, maxResults = 15) {
  const tokens = (query || '')
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ''))
    .filter((t) => t.length >= 2);

  if (tokens.length === 0) return [];

  const index = loadIndex();
  const matched = [];

  for (const [productKey, items] of index.entries()) {
    const normalizedKey = productKey.replace(/[^a-z0-9\s]/g, ' ');
    const allMatch = tokens.every(
      (t) => normalizedKey.includes(t) || (t.length >= 5 && normalizedKey.includes(t.slice(0, -1)))
    );
    if (allMatch) {
      matched.push(...items);
    }
  }

  if (matched.length === 0) return [];

  // Balanced sample across negative, positive, and neutral so both praised & complained aspects appear
  const neg = matched.filter((r) => r.sentiment === 'negative');
  const pos = matched.filter((r) => r.sentiment === 'positive');
  const neu = matched.filter((r) => r.sentiment === 'neutral');

  const picked = [];
  const take = (arr, limit) => {
    const step = arr.length > limit ? Math.floor(arr.length / limit) : 1;
    for (let i = 0; i < arr.length && picked.length < maxResults && limit > 0; i += step) {
      picked.push(arr[i]);
      limit -= 1;
    }
  };

  take(neg, 6);
  take(pos, 6);
  take(neu, 3);

  // Fill any remaining slots if a bucket was smaller
  if (picked.length < maxResults) {
    const seen = new Set(picked.map((r) => r.rowId));
    for (const item of matched) {
      if (picked.length >= maxResults) break;
      if (!seen.has(item.rowId)) {
        picked.push(item);
        seen.add(item.rowId);
      }
    }
  }

  const nowIso = new Date().toISOString();
  return picked.map((r) => ({
    title: `${r.title} — ${r.productName.slice(0, 70)}`,
    content: `Product: ${r.productName} | Price: Rs.${r.price || 'N/A'} | Rating: ${r.rate || 'N/A'}/5 | Review: ${r.title}. ${r.summary}`,
    source: 'Flipkart',
    sourceUrl: `flipkart://dataset/${r.rowId}`,
    publishedAt: nowIso,
  }));
}

module.exports = { fetchFlipkartDatasetPosts };
