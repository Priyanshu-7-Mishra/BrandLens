const mongoose = require('mongoose');

const productTrackerSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    productKeyword: {
      type: String,
      required: [true, 'Product keyword is required'],
      trim: true,
    },
    productDescription: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['own_product', 'competitor_product'],
      default: 'own_product',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ProductTracker', productTrackerSchema);
