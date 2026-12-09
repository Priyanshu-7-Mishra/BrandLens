const mockPosts = [
  // --- Nothing Phone 3 (Relevant Posts) ---
  {
    title: 'Nothing Phone 3 clean OS and glyph lights are awesome!',
    content:
      'Been using Nothing Phone 3 for two weeks. The clean OS has zero bloatware, UI feels super smooth, and the glyph lights are actually useful for notifications. Great value for the price.',
    source: 'Reddit',
    sourceUrl: 'https://reddit.com/r/smartphones/comments/np3_001',
    publishedAt: '2026-11-10T10:15:00Z',
  },
  {
    title: 'Nothing Phone 3 battery drain after latest update',
    content:
      'After the recent software patch, my Nothing Phone 3 battery drains much faster and the phone heats up during charging. Hope they fix this bug soon.',
    source: 'Reddit',
    sourceUrl: 'https://reddit.com/r/nothingtech/comments/np3_002',
    publishedAt: '2026-11-12T14:30:00Z',
  },
  {
    title: 'Feature request for Nothing Phone 3 camera',
    content:
      'Love the Nothing Phone 3 display and UI, but I wish they would add a dedicated pro night mode in the camera app and wireless charging support in the next update or model.',
    source: 'TechForum',
    sourceUrl: 'https://techforum.example.com/threads/np3_003',
    publishedAt: '2026-11-14T09:00:00Z',
  },
  {
    title: 'Nothing Phone 3 vs OnePlus Nord 4 - honest comparison',
    content:
      'Compared Nothing Phone 3 with OnePlus Nord 4. Phone 3 wins on clean OS and unique design, though OnePlus has slightly faster charging.',
    source: 'YouTubeComments',
    sourceUrl: 'https://youtube.com/watch?v=np3_004',
    publishedAt: '2026-11-15T18:45:00Z',
  },
  {
    title: 'Disappointed with Nothing Phone 3 delivery and support',
    content:
      'The phone itself is decent, but delivery was delayed by 5 days and customer support barely responded to my ticket. Very frustrating experience.',
    source: 'Trustpilot',
    sourceUrl: 'https://trustpilot.com/reviews/np3_005',
    publishedAt: '2026-11-16T11:20:00Z',
  },
  {
    title: 'Nothing Phone 3 is the best budget flagship right now',
    content:
      'At this price point, Nothing Phone 3 nails battery life, UI fluidity, and build quality. Easily my favorite smartphone this year.',
    source: 'Twitter',
    sourceUrl: 'https://x.com/techreviewer/status/np3_006',
    publishedAt: '2026-11-18T16:10:00Z',
  },

  // --- Nothing Phone 3 (Irrelevant Noise) ---
  {
    title: 'Phone 3 back cover sale - 50% off accessories',
    content:
      'Buy cheap silicone cases, tempered glass, and car mounts for Phone 3 and other gadgets. Limited time discount on our accessory store!',
    source: 'PromoBlog',
    sourceUrl: 'https://promoblog.example.com/deals/np3_noise_01',
    publishedAt: '2026-11-19T08:00:00Z',
  },
  {
    title: 'Why I switched to a mechanical keyboard for coding',
    content:
      'Nothing beats a good tactile mechanical keyboard when writing code all day. Great battery life on wireless keyboards too.',
    source: 'Reddit',
    sourceUrl: 'https://reddit.com/r/mechanicalkeyboards/comments/np3_noise_02',
    publishedAt: '2026-11-20T12:00:00Z',
  },

  // --- Boat Airdopes 141 (Relevant Posts) ---
  {
    title: 'Boat Airdopes 141 battery backup is insane for the price',
    content:
      'Bought Boat Airdopes 141 last month. Sound quality has punchy bass and the battery lasts forever on a single charge. Unbeatable price.',
    source: 'AmazonReviews',
    sourceUrl: 'https://amazon.in/reviews/airdopes141_001',
    publishedAt: '2026-11-08T09:30:00Z',
  },
  {
    title: 'Boat Airdopes 141 left earbud stopped working',
    content:
      'Facing a weird issue with Boat Airdopes 141—the left earbud keeps disconnecting randomly and mic quality during calls is poor.',
    source: 'Reddit',
    sourceUrl: 'https://reddit.com/r/indiatech/comments/airdopes141_002',
    publishedAt: '2026-11-11T17:15:00Z',
  },
  {
    title: 'Wish Boat Airdopes 141 had app support and better ANC',
    content:
      'For daily commute, Boat Airdopes 141 is comfortable, but I really wish they added equalizer app support and active noise cancellation.',
    source: 'TechForum',
    sourceUrl: 'https://techforum.example.com/threads/airdopes141_003',
    publishedAt: '2026-11-13T13:40:00Z',
  },
  {
    title: 'Boat Airdopes 141 delivery was super fast',
    content:
      'Got my Boat Airdopes 141 delivered the next morning. Build feels sturdy and sound is clear for podcasts and music.',
    source: 'FlipkartReviews',
    sourceUrl: 'https://flipkart.com/reviews/airdopes141_004',
    publishedAt: '2026-11-17T10:05:00Z',
  },
  {
    title: 'Customer support for Boat Airdopes 141 replacement',
    content:
      'Had a charging case issue on my Boat Airdopes 141. Customer support replaced it within a week, though the process took a few follow-ups.',
    source: 'Twitter',
    sourceUrl: 'https://x.com/user99/status/airdopes141_005',
    publishedAt: '2026-11-21T15:50:00Z',
  },

  // --- Boat Airdopes 141 (Irrelevant Noise) ---
  {
    title: 'Luxury boat rental prices in Goa this winter',
    content:
      'Planning a weekend trip? Check out our yacht and boat rental packages with food and music.',
    source: 'TravelBlog',
    sourceUrl: 'https://travelblog.example.com/goa-boat-noise_01',
    publishedAt: '2026-11-22T07:30:00Z',
  },

  // --- OnePlus Nord 4 (Competitor Product) ---
  {
    title: 'OnePlus Nord 4 metal build and fast charging rock',
    content:
      'OnePlus Nord 4 feels premium with its aluminum body. Battery charges in 25 minutes and UI is snappy.',
    source: 'Reddit',
    sourceUrl: 'https://reddit.com/r/oneplus/comments/nord4_001',
    publishedAt: '2026-11-09T11:00:00Z',
  },
  {
    title: 'OnePlus Nord 4 camera struggles in low light',
    content:
      'While OnePlus Nord 4 has great battery and performance, the camera produces noisy photos at night and there is some bloatware in the UI.',
    source: 'TechForum',
    sourceUrl: 'https://techforum.example.com/threads/nord4_002',
    publishedAt: '2026-11-15T19:20:00Z',
  },
  {
    title: 'OnePlus Nord 4 should improve haptic feedback',
    content:
      'Overall a solid phone for the price, but I hope OnePlus adds stronger haptic feedback and cleaner notification controls.',
    source: 'Twitter',
    sourceUrl: 'https://x.com/techfan/status/nord4_003',
    publishedAt: '2026-11-19T20:10:00Z',
  },
  {
    title: 'OnePlus Nord 4 vs Nothing Phone 3 battery test',
    content:
      'Ran a full day battery test on OnePlus Nord 4 and Nothing Phone 3. Both easily last a full day, Nord 4 charges faster.',
    source: 'YouTubeComments',
    sourceUrl: 'https://youtube.com/watch?v=nord4_004',
    publishedAt: '2026-11-20T14:00:00Z',
  },
];

module.exports = mockPosts;
