/* ==========================================================================
   Mock Brand Datasets (Aligned with Backend REST JSON Schema)
   Includes the exact "Nothing" backend payload plus sample brands for demo mode.
   ========================================================================== */

const MOCK_BRANDS = {
  nothing: {
    brand: "Nothing",
    rating: 3.3,
    sentiment: {
      positive: 71,
      neutral: 0,
      negative: 29
    },
    totalMentions: 7,
    suggestions: [
      "Disappointed with Nothing Phone 3 delivery and support",
      "Feature request for Nothing Phone 3 camera",
      "Nothing Phone 3 battery drain after latest update"
    ],
    reviews: [
      {
        id: "6b199e0caf237155b7ac71fd",
        title: "OnePlus Nord 4 vs Nothing Phone 3 battery test",
        content:
          "Ran a full day battery test on OnePlus Nord 4 and Nothing Phone 3. Both easily last a full day, Nord 4 charges faster.",
        source: "YouTubeComments",
        sourceUrl: "https://youtube.com/watch?v=nord4_004",
        rating: 3.4,
        sentiment: "Positive",
        category: "Competitor Comparison",
        aspects: ["battery"],
        publishedAt: "2026-11-20T14:00:00.000Z"
      },
      {
        id: "6b199e0caf237155b7ac71fa",
        title: "Nothing Phone 3 is the best budget flagship right now",
        content:
          "At this price point, Nothing Phone 3 nails battery life, UI fluidity, and build quality. Easily my favorite smartphone this year.",
        source: "Twitter",
        sourceUrl: "https://x.com/techreviewer/status/np3_006",
        rating: 3.4,
        sentiment: "Positive",
        category: "Praise",
        aspects: ["battery", "price", "ui", "build"],
        publishedAt: "2026-11-18T16:10:00.000Z"
      },
      {
        id: "6b199e0caf237155b7ac71f7",
        title: "Disappointed with Nothing Phone 3 delivery and support",
        content:
          "The phone itself is decent, but delivery was delayed by 5 days and customer support barely responded to my ticket. Very frustrating experience.",
        source: "Trustpilot",
        sourceUrl: "https://trustpilot.com/reviews/np3_005",
        rating: 1.4,
        sentiment: "Negative",
        category: "Bug / Issue",
        aspects: ["delivery", "support"],
        publishedAt: "2026-11-16T11:20:00.000Z"
      },
      {
        id: "6b199e0caf237155b7ac71f4",
        title: "Nothing Phone 3 vs OnePlus Nord 4 - honest comparison",
        content:
          "Compared Nothing Phone 3 with OnePlus Nord 4. Phone 3 wins on clean OS and unique design, though OnePlus has slightly faster charging.",
        source: "YouTubeComments",
        sourceUrl: "https://youtube.com/watch?v=np3_004",
        rating: 4.2,
        sentiment: "Positive",
        category: "Competitor Comparison",
        aspects: ["battery", "ui", "build"],
        publishedAt: "2026-11-15T18:45:00.000Z"
      },
      {
        id: "6b199e0caf237155b7ac71f1",
        title: "Feature request for Nothing Phone 3 camera",
        content:
          "Love the Nothing Phone 3 display and UI, but I wish they would add a dedicated pro night mode in the camera app and wireless charging support in the next update or model.",
        source: "TechForum",
        sourceUrl: "https://techforum.example.com/threads/np3_003",
        rating: 3.4,
        sentiment: "Positive",
        category: "Feature Request",
        aspects: ["battery", "ui", "camera", "support", "build"],
        publishedAt: "2026-11-14T09:00:00.000Z"
      },
      {
        id: "6b199e0caf237155b7ac71ee",
        title: "Nothing Phone 3 battery drain after latest update",
        content:
          "After the recent software patch, my Nothing Phone 3 battery drains much faster and the phone heats up during charging. Hope they fix this bug soon.",
        source: "Reddit",
        sourceUrl: "https://reddit.com/r/nothingtech/comments/np3_002",
        rating: 2.2,
        sentiment: "Negative",
        category: "Bug / Issue",
        aspects: ["battery", "ui"],
        publishedAt: "2026-11-12T14:30:00.000Z"
      },
      {
        id: "6b199e0caf237155b7ac71eb",
        title: "Nothing Phone 3 clean OS and glyph lights are awesome!",
        content:
          "Been using Nothing Phone 3 for two weeks. The clean OS has zero bloatware, UI feels super smooth, and the glyph lights are actually useful for notifications. Great value for the price.",
        source: "Reddit",
        sourceUrl: "https://reddit.com/r/smartphones/comments/np3_001",
        rating: 5,
        sentiment: "Positive",
        category: "Praise",
        aspects: ["price", "ui", "build"],
        publishedAt: "2026-11-10T10:15:00.000Z"
      }
    ]
  },

  nike: {
    brand: "Nike",
    domain: "nike.com",
    logoSvg:
      '<svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M7.5 18.6c-1.8 0-3-1.1-2.5-3.1.4-1.5 1.8-3.8 3.2-5.4-.9 2-.7 3.7.7 4.4 1.3.7 3.5.4 6.1-.3L27.5 10.5 13 17.4c-2.2 1-4 1.2-5.5 1.2z" fill="#FFFFFF"/></svg>',
    periods: {
      "3m": {
        rating: 4.3,
        sentiment: { positive: 70, neutral: 19, negative: 11 },
        totalMentions: 6400,
        monthlyTrend: [
          { month: "Oct", positive: 69, neutral: 19, negative: 12 },
          { month: "Nov", positive: 70, neutral: 19, negative: 11 },
          { month: "Dec", positive: 71, neutral: 19, negative: 10 }
        ]
      },
      "6m": {
        rating: 4.2,
        sentiment: { positive: 68, neutral: 20, negative: 12 },
        totalMentions: 12500,
        monthlyTrend: [
          { month: "Jul", positive: 64, neutral: 22, negative: 14 },
          { month: "Aug", positive: 66, neutral: 21, negative: 13 },
          { month: "Sep", positive: 68, neutral: 20, negative: 12 },
          { month: "Oct", positive: 69, neutral: 19, negative: 12 },
          { month: "Nov", positive: 70, neutral: 19, negative: 11 },
          { month: "Dec", positive: 71, neutral: 19, negative: 10 }
        ]
      },
      "12m": {
        rating: 4.1,
        sentiment: { positive: 65, neutral: 22, negative: 13 },
        totalMentions: 24800,
        monthlyTrend: [
          { month: "Jan", positive: 61, neutral: 24, negative: 15 },
          { month: "Feb", positive: 62, neutral: 24, negative: 14 },
          { month: "Mar", positive: 63, neutral: 23, negative: 14 },
          { month: "Apr", positive: 64, neutral: 22, negative: 14 },
          { month: "May", positive: 63, neutral: 23, negative: 14 },
          { month: "Jun", positive: 65, neutral: 22, negative: 13 },
          { month: "Jul", positive: 64, neutral: 22, negative: 14 },
          { month: "Aug", positive: 66, neutral: 21, negative: 13 },
          { month: "Sep", positive: 68, neutral: 20, negative: 12 },
          { month: "Oct", positive: 69, neutral: 19, negative: 12 },
          { month: "Nov", positive: 70, neutral: 19, negative: 11 },
          { month: "Dec", positive: 71, neutral: 19, negative: 10 }
        ]
      }
    },
    suggestions: [
      "Shorten customer support response times on peak release days",
      "Improve sole durability on everyday running trainers",
      "Clarify pricing tiers across flagship drops"
    ],
    reviews: [
      {
        id: "nike-001",
        title: "Lightweight cushioning and reliable fit",
        content: "Great product overall — lightweight cushioning and reliable fit straight out of the box.",
        source: "Trustpilot",
        sourceUrl: "https://trustpilot.com/reviews/nike_001",
        rating: 4.8,
        sentiment: "Positive",
        category: "Praise",
        aspects: ["comfort", "fit"],
        publishedAt: "2026-12-02T11:00:00.000Z"
      },
      {
        id: "nike-002",
        title: "Good quality but pricing feels steep",
        content: "Good quality and clean finish, though pricing feels noticeably higher than last year.",
        source: "Reddit",
        sourceUrl: "https://reddit.com/r/running/comments/nike_002",
        rating: 3.1,
        sentiment: "Neutral",
        category: "Pricing",
        aspects: ["price", "quality"],
        publishedAt: "2026-11-27T15:20:00.000Z"
      },
      {
        id: "nike-003",
        title: "Delayed shipping and slow ticket replies",
        content: "Delivery arrived four days late and support took two follow-ups to issue a shipping update.",
        source: "Trustpilot",
        sourceUrl: "https://trustpilot.com/reviews/nike_003",
        rating: 1.8,
        sentiment: "Negative",
        category: "Bug / Issue",
        aspects: ["delivery", "support"],
        publishedAt: "2026-11-19T09:45:00.000Z"
      },
      {
        id: "nike-004",
        title: "Dependable wet-weather grip on daily miles",
        content: "Best daily trainer I have owned this season; grip in wet weather is consistently dependable.",
        source: "YouTubeComments",
        sourceUrl: "https://youtube.com/watch?v=nike_004",
        rating: 4.9,
        sentiment: "Positive",
        category: "Praise",
        aspects: ["grip", "durability"],
        publishedAt: "2026-11-14T17:10:00.000Z"
      }
    ]
  },

  patagonia: {
    brand: "Patagonia",
    domain: "patagonia.com",
    logoSvg:
      '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 19h18"/><path d="M4 19l5.5-9.5 3.5 5 3-6.5 4 11"/></svg>',
    periods: {
      "3m": {
        rating: 4.6,
        sentiment: { positive: 79, neutral: 14, negative: 7 },
        totalMentions: 4800,
        monthlyTrend: [
          { month: "Oct", positive: 77, neutral: 15, negative: 8 },
          { month: "Nov", positive: 79, neutral: 14, negative: 7 },
          { month: "Dec", positive: 81, neutral: 13, negative: 6 }
        ]
      },
      "6m": {
        rating: 4.5,
        sentiment: { positive: 76, neutral: 16, negative: 8 },
        totalMentions: 9200,
        monthlyTrend: [
          { month: "Jul", positive: 73, neutral: 18, negative: 9 },
          { month: "Aug", positive: 74, neutral: 17, negative: 9 },
          { month: "Sep", positive: 75, neutral: 16, negative: 9 },
          { month: "Oct", positive: 77, neutral: 15, negative: 8 },
          { month: "Nov", positive: 79, neutral: 14, negative: 7 },
          { month: "Dec", positive: 81, neutral: 13, negative: 6 }
        ]
      },
      "12m": {
        rating: 4.5,
        sentiment: { positive: 75, neutral: 16, negative: 9 },
        totalMentions: 18400,
        monthlyTrend: [
          { month: "Jan", positive: 72, neutral: 18, negative: 10 },
          { month: "Feb", positive: 73, neutral: 17, negative: 10 },
          { month: "Mar", positive: 74, neutral: 17, negative: 9 },
          { month: "Apr", positive: 74, neutral: 17, negative: 9 },
          { month: "May", positive: 75, neutral: 16, negative: 9 },
          { month: "Jun", positive: 74, neutral: 17, negative: 9 },
          { month: "Jul", positive: 73, neutral: 18, negative: 9 },
          { month: "Aug", positive: 74, neutral: 17, negative: 9 },
          { month: "Sep", positive: 75, neutral: 16, negative: 9 },
          { month: "Oct", positive: 77, neutral: 15, negative: 8 },
          { month: "Nov", positive: 79, neutral: 14, negative: 7 },
          { month: "Dec", positive: 81, neutral: 13, negative: 6 }
        ]
      }
    },
    suggestions: [
      "Increase winter restock cadence for core waterproof shells",
      "Provide real-time repair workshop turnaround tracking",
      "Standardize sleeve lengths across fleece lines"
    ],
    reviews: [
      {
        id: "pat-001",
        title: "Four winters in and still sheds heavy rain",
        content: "Four winters in and my shell still sheds heavy rain like day one. Worth every dollar.",
        source: "VerifiedBuyer",
        sourceUrl: "https://patagonia.com",
        rating: 5,
        sentiment: "Positive",
        category: "Praise",
        aspects: ["durability", "waterproofing"],
        publishedAt: "2026-12-04T12:00:00.000Z"
      },
      {
        id: "pat-002",
        title: "Core neutral colors out of stock",
        content: "Excellent stitching and warranty support, though core neutral colors are often out of stock.",
        source: "TechForum",
        sourceUrl: "https://outdoorgear.example.com",
        rating: 3.6,
        sentiment: "Neutral",
        category: "Availability",
        aspects: ["inventory", "warranty"],
        publishedAt: "2026-11-29T10:30:00.000Z"
      },
      {
        id: "pat-003",
        title: "Long zipper repair turnaround without updates",
        content: "Sent a jacket in for zipper repair and waited six weeks without an interim status email.",
        source: "Trustpilot",
        sourceUrl: "https://trustpilot.com",
        rating: 2.1,
        sentiment: "Negative",
        category: "Support",
        aspects: ["repair", "support"],
        publishedAt: "2026-11-21T08:15:00.000Z"
      }
    ]
  },

  stripe: {
    brand: "Stripe",
    domain: "stripe.com",
    logoSvg:
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 7.5c-1.2-.8-2.8-1.2-4.4-1.2-2.6 0-4.3 1.2-4.3 3 0 3.7 8.4 2.4 8.4 6.2 0 1.9-1.8 3.2-4.6 3.2-1.8 0-3.6-.5-4.9-1.3"/></svg>',
    periods: {
      "3m": {
        rating: 4.4,
        sentiment: { positive: 72, neutral: 18, negative: 10 },
        totalMentions: 5300,
        monthlyTrend: [
          { month: "Oct", positive: 71, neutral: 18, negative: 11 },
          { month: "Nov", positive: 72, neutral: 18, negative: 10 },
          { month: "Dec", positive: 73, neutral: 18, negative: 9 }
        ]
      },
      "6m": {
        rating: 4.3,
        sentiment: { positive: 70, neutral: 19, negative: 11 },
        totalMentions: 10800,
        monthlyTrend: [
          { month: "Jul", positive: 67, neutral: 21, negative: 12 },
          { month: "Aug", positive: 68, neutral: 20, negative: 12 },
          { month: "Sep", positive: 70, neutral: 19, negative: 11 },
          { month: "Oct", positive: 71, neutral: 18, negative: 11 },
          { month: "Nov", positive: 72, neutral: 18, negative: 10 },
          { month: "Dec", positive: 73, neutral: 18, negative: 9 }
        ]
      },
      "12m": {
        rating: 4.2,
        sentiment: { positive: 68, neutral: 20, negative: 12 },
        totalMentions: 21400,
        monthlyTrend: [
          { month: "Jan", positive: 65, neutral: 22, negative: 13 },
          { month: "Feb", positive: 66, neutral: 21, negative: 13 },
          { month: "Mar", positive: 66, neutral: 21, negative: 13 },
          { month: "Apr", positive: 67, neutral: 21, negative: 12 },
          { month: "May", positive: 68, neutral: 20, negative: 12 },
          { month: "Jun", positive: 68, neutral: 20, negative: 12 },
          { month: "Jul", positive: 67, neutral: 21, negative: 12 },
          { month: "Aug", positive: 68, neutral: 20, negative: 12 },
          { month: "Sep", positive: 70, neutral: 19, negative: 11 },
          { month: "Oct", positive: 71, neutral: 18, negative: 11 },
          { month: "Nov", positive: 72, neutral: 18, negative: 10 },
          { month: "Dec", positive: 73, neutral: 18, negative: 9 }
        ]
      }
    },
    suggestions: [
      "Make automated payout risk-hold explanations more transparent",
      "Simplify multi-currency FX fee previews in dashboard exports",
      "Expand live chat escalation for urgent billing disputes"
    ],
    reviews: [
      {
        id: "str-001",
        title: "Gold standard API docs and webhooks",
        content: "API documentation and webhooks remain the gold standard for shipping checkout in a day.",
        source: "TechForum",
        sourceUrl: "https://stripe.com/docs",
        rating: 4.9,
        sentiment: "Positive",
        category: "Praise",
        aspects: ["api", "docs"],
        publishedAt: "2026-12-03T13:00:00.000Z"
      },
      {
        id: "str-002",
        title: "Reliable uptime, complex FX fee schedules",
        content: "Reliable uptime and clean SDKs, though international fee schedules require careful reading.",
        source: "Reddit",
        sourceUrl: "https://reddit.com",
        rating: 3.3,
        sentiment: "Neutral",
        category: "Pricing",
        aspects: ["pricing", "sdk"],
        publishedAt: "2026-11-26T16:40:00.000Z"
      },
      {
        id: "str-003",
        title: "Verification hold delayed launch payout",
        content: "Account verification hold delayed our launch payout by five business days with generic replies.",
        source: "Trustpilot",
        sourceUrl: "https://trustpilot.com",
        rating: 1.9,
        sentiment: "Negative",
        category: "Support",
        aspects: ["payouts", "support"],
        publishedAt: "2026-11-18T11:05:00.000Z"
      }
    ]
  }
};

/**
 * Parse a brand name or website URL into a clean display name and domain.
 */
function parseBrandInput(rawInput) {
  const trimmed = (rawInput || "").trim();
  const isUrl = /^https?:\/\//i.test(trimmed) || /^[a-z0-9-]+(\.[a-z]{2,})+/i.test(trimmed);

  let domain = "";
  let brandName = trimmed;

  if (isUrl) {
    try {
      const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : "https://" + trimmed;
      const parsed = new URL(normalizedUrl);
      domain = parsed.hostname.replace(/^www\./i, "");
      const base = domain.split(".")[0] || trimmed;
      brandName = base.charAt(0).toUpperCase() + base.slice(1);
    } catch (_) {
      brandName = trimmed;
      domain = trimmed.toLowerCase().replace(/[^a-z0-9]/g, "") + ".com";
    }
  } else {
    brandName = trimmed
      .split(/\s+/)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
    domain = trimmed.toLowerCase().replace(/[^a-z0-9]/g, "") + ".com";
  }

  const lookupKey = brandName.toLowerCase().replace(/[^a-z0-9]/g, "");
  return { brandName, domain, lookupKey };
}

/**
 * Deterministic hash so custom brand entries yield repeatable mock reports.
 */
function hashString(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Build a crisp monogram SVG for any brand without a preset icon.
 */
function createMonogramSvg(brandName) {
  const initials = (brandName || "B")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
  return `<svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true"><text x="16" y="21" text-anchor="middle" fill="#FAF7F2" font-family="DM Sans, sans-serif" font-size="14" font-weight="600">${initials || "B"}</text></svg>`;
}

/**
 * Generate a mock report matching the backend schema for any arbitrary brand input.
 */
function buildCustomBrandPayload(brandName, periodKey) {
  const seed = hashString(brandName.toLowerCase());
  const basePos = 58 + (seed % 18);
  const baseNeg = 9 + (seed % 9);

  const periodAdjust = periodKey === "3m" ? 2 : periodKey === "12m" ? -2 : 0;
  const positive = Math.min(82, Math.max(48, basePos + periodAdjust));
  const negative = Math.min(24, Math.max(6, baseNeg - (periodAdjust > 0 ? 1 : periodAdjust < 0 ? -1 : 0)));
  const neutral = 100 - positive - negative;

  const rating = Number((3.4 + ((positive - 50) / 35) * 1.4).toFixed(1));
  const multiplier = periodKey === "3m" ? 48 : periodKey === "12m" ? 186 : 95;
  const totalMentions = Math.round(((42 + (seed % 65)) * multiplier) / 100) * 100;

  return {
    brand: brandName,
    rating,
    sentiment: { positive, neutral, negative },
    totalMentions,
    suggestions: [
      `Tighten ${brandName} onboarding and post-purchase status updates`,
      "Improve pricing and plan transparency on comparison pages",
      "Address recurring support ticket turnaround delays"
    ],
    reviews: [
      {
        id: `${seed}-1`,
        title: `${brandName} delivers strong everyday reliability`,
        content: `${brandName} delivered a smooth experience from onboarding through daily use — genuinely dependable.`,
        source: "Trustpilot",
        sourceUrl: `https://${brandName.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`,
        rating: 4.7,
        sentiment: "Positive",
        category: "Praise",
        aspects: ["reliability", "ux"],
        publishedAt: "2026-12-03T11:30:00.000Z"
      },
      {
        id: `${seed}-2`,
        title: "Solid core quality, billing docs could be clearer",
        content: `Solid core quality from ${brandName}, though documentation on billing options could be clearer.`,
        source: "Reddit",
        sourceUrl: "https://reddit.com",
        rating: 3.2,
        sentiment: "Neutral",
        category: "Pricing",
        aspects: ["pricing", "docs"],
        publishedAt: "2026-11-24T15:10:00.000Z"
      },
      {
        id: `${seed}-3`,
        title: "Slow support resolution on account changes",
        content: "Support resolution took longer than expected when we needed a quick account change.",
        source: "TechForum",
        sourceUrl: "https://techforum.example.com",
        rating: 2.1,
        sentiment: "Negative",
        category: "Bug / Issue",
        aspects: ["support"],
        publishedAt: "2026-11-15T09:20:00.000Z"
      },
      {
        id: `${seed}-4`,
        title: "Thoughtful attention to detail in recent updates",
        content: "Thoughtful attention to detail and consistent reliability across recent updates.",
        source: "Twitter",
        sourceUrl: "https://x.com",
        rating: 4.4,
        sentiment: "Positive",
        category: "Praise",
        aspects: ["ui", "updates"],
        publishedAt: "2026-11-08T18:00:00.000Z"
      }
    ]
  };
}

/**
 * Retrieve raw mock payload (mirroring what the backend REST endpoint returns).
 */
function getMockBrandReport(rawBrandInput, periodKey = "6m") {
  const { brandName, lookupKey } = parseBrandInput(rawBrandInput);
  const preset = MOCK_BRANDS[lookupKey];

  if (!preset) {
    return buildCustomBrandPayload(brandName, periodKey);
  }

  // Presets shaped directly like the backend payload (e.g. "Nothing")
  if (!preset.periods) {
    return preset;
  }

  const periodData = preset.periods[periodKey] || preset.periods["6m"];
  return {
    brand: preset.brand,
    domain: preset.domain,
    logoSvg: preset.logoSvg,
    rating: periodData.rating,
    sentiment: { ...periodData.sentiment },
    totalMentions: periodData.totalMentions,
    monthlyTrend: periodData.monthlyTrend,
    suggestions: preset.suggestions,
    reviews: preset.reviews
  };
}
