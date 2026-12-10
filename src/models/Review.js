const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    trackerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductTracker',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    source: {
      type: String,
      required: true,
      trim: true,
    },
    sourceUrl: {
      type: String,
      required: true,
      trim: true,
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
    sentimentScore: {
      type: Number,
      required: true,
    },
    sentimentLabel: {
      type: String,
      enum: ['Positive', 'Neutral', 'Negative'],
      required: true,
    },
    derivedRating: {
      type: Number,
      min: 1,
      max: 5,
      required: true,
    },
    feedbackCategory: {
      type: String,
      enum: ['Praise', 'Bug / Issue', 'Feature Request', 'Competitor Comparison', 'General'],
      required: true,
    },
    aspects: {
      type: [String],
      default: [],
    },
    praisedAspects: {
      type: [String],
      default: [],
    },
    complainedAspects: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

reviewSchema.index({ trackerId: 1, sourceUrl: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
