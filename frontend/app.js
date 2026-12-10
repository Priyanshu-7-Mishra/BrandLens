/* ==========================================================================
   BrandLens — Dynamic Application Controller
   ========================================================================== */

(function () {
  "use strict";

  // Set window.BRANDLENS_CONFIG.apiBaseUrl (or pass ?api=https://...) to connect your REST backend
  const urlParams = new URLSearchParams(window.location.search);
  window.BRANDLENS_CONFIG = Object.assign(
    {
      apiBaseUrl: urlParams.get("api") || "",
      analyzeEndpoint: "/analyze"
    },
    window.BRANDLENS_CONFIG || {}
  );

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const PERIOD_LABELS = {
    "3m": "Last 3 Months",
    "6m": "Last 6 Months",
    "12m": "Last 12 Months"
  };

  const state = {
    currentView: "home",
    currentBrandInput: "Nothing",
    currentPeriod: "6m",
    currentReport: null,
    isAnalyzing: false,
    history: []
  };

  // DOM References
  const appShell = document.getElementById("appShell");
  const navItems = document.querySelectorAll(".nav-item[data-nav]");
  const navTriggers = document.querySelectorAll("[data-nav]");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const tabletCollapseBtn = document.getElementById("tabletCollapseBtn");
  const sidebarBackdrop = document.getElementById("sidebarBackdrop");

  const views = {
    home: document.getElementById("view-home"),
    report: document.getElementById("view-report"),
    history: document.getElementById("view-history"),
    about: document.getElementById("view-about")
  };

  // Home Form & Loading Elements
  const analyzeForm = document.getElementById("analyzeForm");
  const brandInputWrap = document.getElementById("brandInputWrap");
  const brandInput = document.getElementById("brandInput");
  const inputClearBtn = document.getElementById("inputClearBtn");
  const analyzeBtn = document.getElementById("analyzeBtn");
  const analyzeBtnText = document.getElementById("analyzeBtnText");
  const formError = document.getElementById("formError");
  const analysisLoading = document.getElementById("analysisLoading");
  const loadingStatusText = document.getElementById("loadingStatusText");
  const loadingProgressBar = document.getElementById("loadingProgressBar");
  const loadingProgressFill = document.getElementById("loadingProgressFill");
  const popularShowcase = document.getElementById("popularShowcase");
  const popularChipsTrack = document.getElementById("popularChipsTrack");

  // Theme & Snowfall Elements
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const themeToggleLabel = document.getElementById("themeToggleLabel");
  const mobileThemeToggleBtn = document.getElementById("mobileThemeToggleBtn");
  const snowCanvas = document.getElementById("snowCanvas");

  // Report Elements
  const backToHomeBtn = document.getElementById("backToHomeBtn");
  const periodSelect = document.getElementById("periodSelect");
  const downloadReportBtn = document.getElementById("downloadReportBtn");
  const downloadToast = document.getElementById("downloadToast");
  const viewAllReviewsBtn = document.getElementById("viewAllReviewsBtn");

  // Modal Elements
  const reviewsModal = document.getElementById("reviewsModal");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const modalSubtitle = document.getElementById("modalSubtitle");
  const modalReviewsBody = document.getElementById("modalReviewsBody");
  const filterTabs = document.querySelectorAll(".filter-tab[data-filter]");

  let scrollObserver = null;
  let toastTimer = null;
  let typingPulseTimer = null;
  let snowController = null;

  /* ------------------------------------------------------------------------
     Dynamic Backend Normalization Helpers
     Converts raw backend JSON into a consistent, render-ready report object.
     ------------------------------------------------------------------------ */
  function formatDateLabel(dateValue) {
    if (!dateValue) return "9 Dec 2026";
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return String(dateValue);
    return parsed.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function formatSourceName(source) {
    if (!source) return "Web";
    // Convert PascalCase like "YouTubeComments" -> "YouTube Comments"
    return String(source)
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
      .replace(/\bYou Tube\b/g, "YouTube")
      .trim();
  }

  function sanitizeUrl(url) {
    if (!url || typeof url !== "string") return "";
    return /^https?:\/\//i.test(url.trim()) ? url.trim() : "";
  }

  function normalizeSentimentLabel(val) {
    const lower = String(val || "neutral").trim().toLowerCase();
    if (lower === "positive" || lower === "neutral" || lower === "negative") {
      return lower;
    }
    return "neutral";
  }

  function computeReconciledCounts(totalMentions, sentiment, reviews) {
    const total = Math.max(0, Math.round(Number(totalMentions) || 0));
    if (total === 0) {
      return { positiveMentions: 0, neutralMentions: 0, negativeMentions: 0 };
    }

    // When backend reviews represent the full set, count directly if consistent
    if (Array.isArray(reviews) && reviews.length === total) {
      let pos = 0;
      let neu = 0;
      let neg = 0;
      reviews.forEach((r) => {
        if (r.sentiment === "positive") pos += 1;
        else if (r.sentiment === "negative") neg += 1;
        else neu += 1;
      });
      return { positiveMentions: pos, neutralMentions: neu, negativeMentions: neg };
    }

    const posCount = Math.round((total * sentiment.positive) / 100);
    const negCount = Math.round((total * sentiment.negative) / 100);
    const neuCount = Math.max(0, total - posCount - negCount);
    return {
      positiveMentions: posCount,
      neutralMentions: neuCount,
      negativeMentions: negCount
    };
  }

  function deriveTrendFromReviews(reviews, fallbackSentiment) {
    const datedReviews = reviews
      .map((r) => ({ ...r, _ts: r.publishedAt ? new Date(r.publishedAt).getTime() : NaN }))
      .filter((r) => !Number.isNaN(r._ts))
      .sort((a, b) => a._ts - b._ts);

    if (datedReviews.length === 0) {
      return {
        trendSubtitle: "Overall sentiment snapshot (%)",
        monthlyTrend: [{ month: "Current", ...fallbackSentiment }]
      };
    }

    const monthKeys = new Set(
      datedReviews.map((r) => {
        const d = new Date(r._ts);
        return `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
      })
    );

    const toPctTriple = (pos, neu, neg) => {
      const sum = pos + neu + neg;
      if (!sum) return { positive: 0, neutral: 100, negative: 0 };
      const pPct = Math.round((pos / sum) * 100);
      const nPct = Math.round((neg / sum) * 100);
      const uPct = Math.max(0, 100 - pPct - nPct);
      return { positive: pPct, neutral: uPct, negative: nPct };
    };

    // Multi-month reviews: aggregate share per month
    if (monthKeys.size >= 2) {
      const buckets = new Map();
      datedReviews.forEach((r) => {
        const d = new Date(r._ts);
        const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
        const label = d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
        if (!buckets.has(key)) {
          buckets.set(key, { month: label, pos: 0, neu: 0, neg: 0 });
        }
        const b = buckets.get(key);
        if (r.sentiment === "positive") b.pos += 1;
        else if (r.sentiment === "negative") b.neg += 1;
        else b.neu += 1;
      });

      return {
        trendSubtitle: "Monthly positive, neutral, and negative share (%)",
        monthlyTrend: Array.from(buckets.values()).map((b) => ({
          month: b.month,
          ...toPctTriple(b.pos, b.neu, b.neg)
        }))
      };
    }

    // Single-month reviews: plot cumulative sentiment trajectory across dates
    const dayBuckets = new Map();
    datedReviews.forEach((r) => {
      const d = new Date(r._ts);
      const dayKey = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
      if (!dayBuckets.has(dayKey)) {
        dayBuckets.set(dayKey, { month: dayLabel, pos: 0, neu: 0, neg: 0 });
      }
      const b = dayBuckets.get(dayKey);
      if (r.sentiment === "positive") b.pos += 1;
      else if (r.sentiment === "negative") b.neg += 1;
      else b.neu += 1;
    });

    let cumPos = 0;
    let cumNeu = 0;
    let cumNeg = 0;
    const trajectory = Array.from(dayBuckets.values()).map((b) => {
      cumPos += b.pos;
      cumNeu += b.neu;
      cumNeg += b.neg;
      return {
        month: b.month,
        ...toPctTriple(cumPos, cumNeu, cumNeg)
      };
    });

    return {
      trendSubtitle: "Cumulative sentiment trajectory across review dates (%)",
      monthlyTrend: trajectory
    };
  }

  function normalizeReportData(raw, periodKey = state.currentPeriod) {
    if (!raw || typeof raw !== "object") {
      throw new Error("Invalid report payload received.");
    }

    const brandName = String(raw.brand || "Brand").trim();
    const parsed = parseBrandInput(brandName);

    const rawSentiment = raw.sentiment || {};
    const pos = Math.max(0, Math.min(100, Math.round(Number(rawSentiment.positive) || 0)));
    const neg = Math.max(0, Math.min(100 - pos, Math.round(Number(rawSentiment.negative) || 0)));
    const neu =
      rawSentiment.neutral !== undefined
        ? Math.max(0, Math.min(100, Math.round(Number(rawSentiment.neutral))))
        : Math.max(0, 100 - pos - neg);
    const sentiment = { positive: pos, neutral: neu, negative: neg };

    const normalizedReviews = (Array.isArray(raw.reviews) ? raw.reviews : []).map((r, idx) => ({
      id: r.id || r._id || `rev-${idx}`,
      title: String(r.title || "").trim(),
      content: String(r.content || r.quote || "").trim(),
      author: r.author ? String(r.author).trim() : "",
      source: formatSourceName(r.source),
      sourceUrl: sanitizeUrl(r.sourceUrl),
      rating: Math.max(0, Math.min(5, Number(r.rating) || 0)),
      sentiment: normalizeSentimentLabel(r.sentiment),
      category: String(r.category || "").trim(),
      aspects: Array.isArray(r.aspects) ? r.aspects.map((a) => String(a).trim()).filter(Boolean) : [],
      publishedAt: r.publishedAt || r.date || ""
    }));

    const totalMentions =
      raw.totalMentions !== undefined ? Math.max(0, Math.round(Number(raw.totalMentions))) : normalizedReviews.length;

    const counts = computeReconciledCounts(totalMentions, sentiment, normalizedReviews);

    const normalizedSuggestions = (Array.isArray(raw.suggestions) ? raw.suggestions : []).map((s) => {
      if (typeof s === "string") {
        return { title: s.trim(), detail: "" };
      }
      return {
        title: String((s && s.title) || "").trim(),
        detail: String((s && s.detail) || "").trim()
      };
    }).filter((s) => s.title);

    // Derive latest analysis date from reviews if backend didn't specify analysisDate
    let analysisDate = raw.analysisDate ? formatDateLabel(raw.analysisDate) : "";
    if (!analysisDate && normalizedReviews.length > 0) {
      const timestamps = normalizedReviews
        .map((r) => new Date(r.publishedAt).getTime())
        .filter((t) => !Number.isNaN(t));
      if (timestamps.length > 0) {
        analysisDate = formatDateLabel(new Date(Math.max(...timestamps)));
      }
    }
    if (!analysisDate) {
      analysisDate = formatDateLabel(new Date());
    }

    let monthlyTrend = raw.monthlyTrend;
    let trendSubtitle = "Monthly positive, neutral, and negative share (%)";
    if (!Array.isArray(monthlyTrend) || monthlyTrend.length === 0) {
      const derived = deriveTrendFromReviews(normalizedReviews, sentiment);
      monthlyTrend = derived.monthlyTrend;
      trendSubtitle = derived.trendSubtitle;
    }

    const activePeriod = raw.period || periodKey || "6m";

    return {
      brand: brandName,
      domain: raw.domain || parsed.domain,
      logoSvg: raw.logoSvg || createMonogramSvg(brandName),
      analysisDate,
      period: activePeriod,
      periodLabel: raw.periodLabel || PERIOD_LABELS[activePeriod] || "Recent Mentions",
      rating: Math.max(0, Math.min(5, Number(raw.rating) || 0)),
      sentiment,
      totalMentions,
      ...counts,
      monthlyTrend,
      trendSubtitle,
      suggestions: normalizedSuggestions,
      reviews: normalizedReviews,
      isLiveApi: Boolean(raw._isLiveApi)
    };
  }

  /* ------------------------------------------------------------------------
     API Boundary: analyzeBrand(brandName, period)
     Automatically calls your REST API when BRANDLENS_CONFIG.apiBaseUrl is set,
     and falls back cleanly to mock data otherwise.
     ------------------------------------------------------------------------ */
  async function analyzeBrand(brandName, period = state.currentPeriod) {
    const baseUrl = (window.BRANDLENS_CONFIG.apiBaseUrl || "").replace(/\/+$/, "");

    if (baseUrl) {
      const endpoint = `${baseUrl}${window.BRANDLENS_CONFIG.analyzeEndpoint}?brand=${encodeURIComponent(
        brandName
      )}&period=${encodeURIComponent(period)}`;

      const response = await fetch(endpoint, {
        method: "GET",
        headers: { Accept: "application/json" }
      });

      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }

      const json = await response.json();
      return normalizeReportData({ ...json, _isLiveApi: true }, period);
    }

    const mockRaw = getMockBrandReport(brandName, period);
    return normalizeReportData(mockRaw, period);
  }

  /* ------------------------------------------------------------------------
     Navigation & Page Transitions
     ------------------------------------------------------------------------ */
  function closeMobileDrawer() {
    appShell.classList.remove("is-mobile-nav-open");
    if (mobileMenuBtn) {
      mobileMenuBtn.setAttribute("aria-expanded", "false");
    }
  }

  function updateSidebarActive(targetView) {
    const activeNav = targetView === "report" ? "home" : targetView;
    navItems.forEach((item) => {
      const isMatch = item.dataset.nav === activeNav;
      item.classList.toggle("is-active", isMatch);
      if (isMatch) {
        item.setAttribute("aria-current", "page");
      } else {
        item.removeAttribute("aria-current");
      }
    });
  }

  function switchView(targetName) {
    if (!views[targetName] || state.currentView === targetName) {
      closeMobileDrawer();
      return;
    }

    const oldView = views[state.currentView];
    const nextView = views[targetName];
    state.currentView = targetName;
    updateSidebarActive(targetName);
    closeMobileDrawer();

    if (targetName === "history") {
      renderHistoryList();
    }

    const reduced = prefersReducedMotion();
    if (reduced) {
      oldView.classList.remove("is-active", "is-leaving");
      oldView.hidden = true;
      nextView.hidden = false;
      nextView.classList.add("is-active");
      observeScrollReveals(nextView);
      window.scrollTo({ top: 0 });
      return;
    }

    oldView.classList.add("is-leaving");
    oldView.classList.remove("is-active");

    setTimeout(() => {
      oldView.hidden = true;
      oldView.classList.remove("is-leaving");

      nextView.hidden = false;
      nextView.classList.remove("is-active");
      void nextView.offsetWidth;
      nextView.classList.add("is-active");

      observeScrollReveals(nextView);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 180);
  }

  /* ------------------------------------------------------------------------
     Scroll Reveal via IntersectionObserver
     ------------------------------------------------------------------------ */
  function revealSectionChildren(section) {
    section.querySelectorAll(".suggestion-item, .review-card").forEach((child) => {
      requestAnimationFrame(() => child.classList.add("is-revealed"));
    });
  }

  function setupScrollObserver() {
    if (scrollObserver) {
      scrollObserver.disconnect();
    }

    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal-on-scroll").forEach((el) => {
        el.classList.add("is-visible");
        revealSectionChildren(el);
      });
      return;
    }

    scrollObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealSectionChildren(entry.target);
            scrollObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -20px 0px" }
    );
  }

  function observeScrollReveals(container) {
    if (!container) return;
    const targets = container.querySelectorAll(".reveal-on-scroll");
    if (prefersReducedMotion() || !scrollObserver) {
      targets.forEach((el) => {
        el.classList.add("is-visible");
        revealSectionChildren(el);
      });
      return;
    }
    targets.forEach((el) => {
      if (el.classList.contains("is-visible")) {
        revealSectionChildren(el);
      } else {
        scrollObserver.observe(el);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Number Count-Up Animation
     ------------------------------------------------------------------------ */
  function animateCount(el, targetValue, duration = 850, formatter = (v) => v.toLocaleString()) {
    if (!el) return;
    if (prefersReducedMotion()) {
      el.textContent = formatter(targetValue);
      return;
    }

    const startTime = performance.now();
    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = targetValue * eased;
      el.textContent = formatter(current);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = formatter(targetValue);
      }
    };
    requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------------------
     Report Renderer: renderReport(rawOrNormalizedData)
     Accepts raw backend JSON directly OR already normalized report data.
     ------------------------------------------------------------------------ */
  function renderReport(inputData) {
    const data =
      inputData && inputData.monthlyTrend && inputData.positiveMentions !== undefined
        ? inputData
        : normalizeReportData(inputData, state.currentPeriod);

    state.currentReport = data;
    const reduced = prefersReducedMotion();

    // Ensure report view is active if renderReport(backendJson) is called externally
    if (state.currentView !== "report") {
      switchView("report");
    }

    // Top Header
    document.getElementById("reportBrandLogo").innerHTML = data.logoSvg;
    document.getElementById("reportBrandName").textContent = data.brand;
    document.getElementById("reportBrandDomain").textContent = data.domain;
    document.getElementById("reportDate").textContent = data.analysisDate;
    document.getElementById("reportPeriodLabel").textContent = data.periodLabel;
    periodSelect.value = data.period;

    const modeBadge = document.getElementById("reportDataModeBadge");
    if (modeBadge) {
      modeBadge.textContent = data.isLiveApi ? "Live Backend API" : "Sample Dataset · API Ready";
    }

    // Overall Rating & Stars
    const ratingEl = document.getElementById("overallRatingValue");
    animateCount(ratingEl, data.rating, 750, (val) => val.toFixed(1));
    document.getElementById("ratingMentionsInline").textContent = data.totalMentions.toLocaleString();
    renderStarRating(document.getElementById("overallStars"), data.rating, {
      size: 21,
      animate: !reduced,
      baseDelay: 120,
      stepDelay: 70
    });

    // Sentiment Overview Donut, Legend Bars & Percentages
    animateCount(document.getElementById("donutCenterPct"), data.sentiment.positive, 900, (v) => `${Math.round(v)}%`);
    animateCount(document.getElementById("pctPositive"), data.sentiment.positive, 900, (v) => `${Math.round(v)}%`);
    animateCount(document.getElementById("pctNeutral"), data.sentiment.neutral, 900, (v) => `${Math.round(v)}%`);
    animateCount(document.getElementById("pctNegative"), data.sentiment.negative, 900, (v) => `${Math.round(v)}%`);
    renderSentimentDonut(data.sentiment, reduced);

    // Quick Stats (Total, Positive, Negative mentions)
    animateCount(document.getElementById("statTotalMentions"), data.totalMentions, 880, (v) =>
      Math.round(v).toLocaleString()
    );
    animateCount(document.getElementById("statPositiveMentions"), data.positiveMentions, 880, (v) =>
      Math.round(v).toLocaleString()
    );
    animateCount(document.getElementById("statNegativeMentions"), data.negativeMentions, 880, (v) =>
      Math.round(v).toLocaleString()
    );

    document.getElementById("statPositiveShare").textContent = `${data.sentiment.positive}% of total volume`;
    document.getElementById("statNegativeShare").textContent = `${data.sentiment.negative}% of total volume`;

    // Sentiment Trend Chart
    const trendSubtitleEl = document.getElementById("trendCardSubtitle");
    if (trendSubtitleEl) {
      trendSubtitleEl.textContent = data.trendSubtitle;
    }
    renderSentimentTrendChart(data.monthlyTrend, reduced);

    // Top Improvement Suggestions (supports both string[] and {title, detail}[])
    const suggestionsList = document.getElementById("suggestionsList");
    const bottomRevealSection = suggestionsList.closest(".reveal-on-scroll");
    const bottomAlreadyVisible =
      reduced || !bottomRevealSection || bottomRevealSection.classList.contains("is-visible");

    suggestionsList.innerHTML = "";
    if (data.suggestions.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty-state-note";
      empty.textContent = "No improvement suggestions surfaced for this period.";
      suggestionsList.appendChild(empty);
    } else {
      data.suggestions.forEach((item, idx) => {
        const li = document.createElement("li");
        li.className = "suggestion-item";
        li.style.setProperty("--item-delay", `${idx * 80}ms`);
        li.innerHTML = `
          <span class="suggestion-badge" aria-hidden="true">${idx + 1}</span>
          <div>
            <strong class="suggestion-title">${escapeHtml(item.title)}</strong>
            ${item.detail ? `<p class="suggestion-detail">${escapeHtml(item.detail)}</p>` : ""}
          </div>
        `;
        suggestionsList.appendChild(li);
        if (bottomAlreadyVisible) {
          requestAnimationFrame(() => li.classList.add("is-revealed"));
        }
      });
    }

    // Customer Feedback Preview (top 3 reviews)
    const reviewsList = document.getElementById("reviewsList");
    reviewsList.innerHTML = "";
    if (data.reviews.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state-note";
      empty.textContent = "No customer reviews returned for this brand yet.";
      reviewsList.appendChild(empty);
      viewAllReviewsBtn.hidden = true;
    } else {
      viewAllReviewsBtn.hidden = false;
      data.reviews.slice(0, 3).forEach((review, idx) => {
        const card = buildReviewCard(review, idx, !reduced);
        reviewsList.appendChild(card);
        if (bottomAlreadyVisible) {
          requestAnimationFrame(() => card.classList.add("is-revealed"));
        }
      });
    }

    // Staggered entrance across report cards
    const cards = views.report.querySelectorAll(".report-card");
    cards.forEach((card, idx) => {
      card.classList.remove("is-stagger-in", "is-stagger-init");
      if (!reduced) {
        card.classList.add("is-stagger-init");
        card.style.setProperty("--stagger-delay", `${idx * 70}ms`);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            card.classList.add("is-stagger-in");
          });
        });
      }
    });
  }

  function buildReviewCard(review, index, animateStars) {
    const article = document.createElement("article");
    article.className = "review-card";
    article.style.setProperty("--item-delay", `${index * 85}ms`);

    const top = document.createElement("div");
    top.className = "review-top";

    const ratingGroup = document.createElement("div");
    ratingGroup.className = "review-rating-group";

    const starsWrap = document.createElement("div");
    starsWrap.className = "review-stars";
    renderStarRating(starsWrap, review.rating, {
      size: 14,
      animate: animateStars,
      baseDelay: 140 + index * 90,
      stepDelay: 35
    });

    const ratingNum = document.createElement("span");
    ratingNum.className = "review-rating-num";
    ratingNum.textContent = review.rating.toFixed(1);

    ratingGroup.appendChild(starsWrap);
    ratingGroup.appendChild(ratingNum);

    const badges = document.createElement("div");
    badges.className = "review-badges";

    if (review.category) {
      const cat = document.createElement("span");
      cat.className = "review-category";
      cat.textContent = review.category;
      badges.appendChild(cat);
    }

    const pill = document.createElement("span");
    pill.className = `sentiment-pill sentiment-pill--${review.sentiment}`;
    pill.textContent = review.sentiment;
    badges.appendChild(pill);

    top.appendChild(ratingGroup);
    top.appendChild(badges);
    article.appendChild(top);

    if (review.title) {
      const titleEl = document.createElement("h3");
      titleEl.className = "review-title";
      titleEl.textContent = review.title;
      article.appendChild(titleEl);
    }

    if (review.content) {
      const quote = document.createElement("p");
      quote.className = "review-quote";
      quote.textContent = review.content;
      article.appendChild(quote);
    }

    if (review.aspects && review.aspects.length > 0) {
      const aspectsWrap = document.createElement("div");
      aspectsWrap.className = "review-aspects";
      review.aspects.slice(0, 5).forEach((aspect) => {
        const chip = document.createElement("span");
        chip.className = "aspect-chip";
        chip.textContent = aspect;
        aspectsWrap.appendChild(chip);
      });
      article.appendChild(aspectsWrap);
    }

    const footer = document.createElement("div");
    footer.className = "review-footer";

    const metaParts = [];
    if (review.author) metaParts.push(review.author);
    if (review.source) metaParts.push(review.source);
    if (review.publishedAt) metaParts.push(formatDateLabel(review.publishedAt));

    const meta = document.createElement("span");
    meta.className = "review-meta";
    meta.textContent = metaParts.join(" · ");
    footer.appendChild(meta);

    if (review.sourceUrl) {
      const link = document.createElement("a");
      link.className = "review-source-link";
      link.href = review.sourceUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.innerHTML =
        '<span>Source</span><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
      footer.appendChild(link);
    }

    article.appendChild(footer);
    return article;
  }

  /* ------------------------------------------------------------------------
     Analysis Loading Sequence & Brand Submission
     ------------------------------------------------------------------------ */
  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function runDemoAnalysis(rawInput) {
    if (state.isAnalyzing) return;

    const cleaned = rawInput.trim();
    if (!cleaned) {
      formError.textContent = "Please enter a brand name or website URL to analyze.";
      formError.hidden = false;
      brandInput.focus();
      return;
    }

    formError.hidden = true;
    state.isAnalyzing = true;
    state.currentBrandInput = cleaned;

    analyzeBtn.disabled = true;
    analyzeBtn.classList.add("is-loading");
    analyzeBtnText.textContent = "Analyzing...";
    analysisLoading.hidden = false;

    const stages = document.querySelectorAll("#loadingStages .loading-stage");
    stages.forEach((el) => el.classList.remove("is-active", "is-done"));

    const steps = [
      { message: "Collecting public mentions...", pct: 34, duration: 520 },
      { message: "Analyzing customer sentiment...", pct: 70, duration: 540 },
      { message: "Preparing your report...", pct: 100, duration: 440 }
    ];

    const stepFactor = prefersReducedMotion() ? 0.3 : 1;

    try {
      const fetchPromise = analyzeBrand(cleaned, state.currentPeriod);

      for (let i = 0; i < steps.length; i += 1) {
        const step = steps[i];
        stages.forEach((el, idx) => {
          el.classList.toggle("is-done", idx < i);
          el.classList.toggle("is-active", idx === i);
        });
        loadingStatusText.textContent = step.message;
        loadingProgressFill.style.width = `${step.pct}%`;
        loadingProgressBar.setAttribute("aria-valuenow", String(step.pct));
        await wait(step.duration * stepFactor);
      }

      const reportData = await fetchPromise;
      stages.forEach((el) => {
        el.classList.remove("is-active");
        el.classList.add("is-done");
      });

      addToHistory(reportData);
      switchView("report");
      setTimeout(() => {
        renderReport(reportData);
      }, prefersReducedMotion() ? 0 : 210);
    } catch (err) {
      formError.textContent = `Could not analyze "${cleaned}": ${err.message || "Request failed."}`;
      formError.hidden = false;
    } finally {
      state.isAnalyzing = false;
      analyzeBtn.disabled = false;
      analyzeBtn.classList.remove("is-loading");
      analyzeBtnText.textContent = "Analyze";
      analysisLoading.hidden = true;
      loadingProgressFill.style.width = "0%";
      loadingProgressBar.setAttribute("aria-valuenow", "0");
    }
  }

  function addToHistory(report) {
    const existsIdx = state.history.findIndex(
      (item) => item.brand.toLowerCase() === report.brand.toLowerCase()
    );
    if (existsIdx !== -1) {
      state.history.splice(existsIdx, 1);
    }
    state.history.unshift(report);
    if (state.history.length > 10) {
      state.history.pop();
    }
  }

  /* ------------------------------------------------------------------------
     History List View
     ------------------------------------------------------------------------ */
  function renderHistoryList() {
    const container = document.getElementById("historyList");
    container.innerHTML = "";

    state.history.forEach((item) => {
      const card = document.createElement("article");
      card.className = "card history-item";
      card.innerHTML = `
        <div class="history-brand">
          <div class="history-logo" aria-hidden="true">${item.logoSvg}</div>
          <div>
            <h2 class="history-name">${escapeHtml(item.brand)}</h2>
            <p class="history-meta">${escapeHtml(item.domain)} · ${escapeHtml(item.analysisDate)} · ${escapeHtml(item.periodLabel)}</p>
          </div>
        </div>
        <div class="history-metrics">
          <div class="history-stat">
            <span class="history-stat-val">${item.rating.toFixed(1)} / 5</span>
            <span class="history-stat-lbl">Rating</span>
          </div>
          <div class="history-stat">
            <span class="history-stat-val" style="color: var(--sentiment-positive)">${item.sentiment.positive}%</span>
            <span class="history-stat-lbl">Positive</span>
          </div>
          <div class="history-stat">
            <span class="history-stat-val">${item.totalMentions.toLocaleString()}</span>
            <span class="history-stat-lbl">Mentions</span>
          </div>
          <button type="button" class="btn btn-secondary">Open Report</button>
        </div>
      `;

      card.querySelector("button").addEventListener("click", () => {
        state.currentBrandInput = item.brand;
        state.currentPeriod = item.period || "6m";
        switchView("report");
        setTimeout(() => {
          renderReport(item);
        }, prefersReducedMotion() ? 0 : 210);
      });

      container.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------------
     Download Report via JavaScript Blob
     ------------------------------------------------------------------------ */
  function downloadCurrentReport() {
    const data = state.currentReport;
    if (!data) return;

    // Future backend PDF endpoint:
    // window.location.href = `${window.BRANDLENS_CONFIG.apiBaseUrl}/reports/${encodeURIComponent(data.brand)}/export.pdf?period=${data.period}`;

    const lines = [
      `BRANDLENS — BRAND IMAGE ANALYSIS REPORT`,
      `========================================`,
      `Brand: ${data.brand} (${data.domain})`,
      `Analysis Date: ${data.analysisDate}`,
      `Period: ${data.periodLabel}`,
      ``,
      `OVERALL SUMMARY`,
      `Overall Rating: ${data.rating.toFixed(1)} / 5.0`,
      `Total Mentions: ${data.totalMentions.toLocaleString()}`,
      `Positive: ${data.sentiment.positive}% (${data.positiveMentions.toLocaleString()})`,
      `Neutral:  ${data.sentiment.neutral}% (${data.neutralMentions.toLocaleString()})`,
      `Negative: ${data.sentiment.negative}% (${data.negativeMentions.toLocaleString()})`,
      ``,
      `SENTIMENT TREND`,
      ...data.monthlyTrend.map(
        (m) => `${m.month}: Positive ${m.positive}% | Neutral ${m.neutral}% | Negative ${m.negative}%`
      ),
      ``,
      `TOP IMPROVEMENT SUGGESTIONS`,
      ...data.suggestions.map((s, idx) => `${idx + 1}. ${s.title}${s.detail ? " — " + s.detail : ""}`),
      ``,
      `CUSTOMER FEEDBACK (${data.reviews.length})`,
      ...data.reviews.map(
        (r) =>
          `- [${r.sentiment.toUpperCase()} · ${r.rating.toFixed(1)}/5${r.category ? " · " + r.category : ""}] ${
            r.title ? r.title + ": " : ""
          }"${r.content}" (${r.source}${r.publishedAt ? ", " + formatDateLabel(r.publishedAt) : ""})`
      )
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = data.brand.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    link.href = url;
    link.download = `${slug}-brand-report-${data.period}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    downloadToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      downloadToast.hidden = true;
    }, 2400);
  }

  /* ------------------------------------------------------------------------
     All Reviews Modal
     ------------------------------------------------------------------------ */
  function openReviewsModal(filter = "all") {
    if (!state.currentReport) return;
    const reviews = state.currentReport.reviews;
    modalSubtitle.textContent = `Showing ${reviews.length} review${reviews.length === 1 ? "" : "s"} for ${state.currentReport.brand}`;

    // Update filter tab counts dynamically
    const counts = {
      all: reviews.length,
      positive: reviews.filter((r) => r.sentiment === "positive").length,
      neutral: reviews.filter((r) => r.sentiment === "neutral").length,
      negative: reviews.filter((r) => r.sentiment === "negative").length
    };
    const labels = { all: "All", positive: "Positive", neutral: "Neutral", negative: "Negative" };
    filterTabs.forEach((tab) => {
      const f = tab.dataset.filter;
      tab.textContent = `${labels[f]} (${counts[f]})`;
    });

    renderModalReviews(filter);
    reviewsModal.hidden = false;
    closeModalBtn.focus();
  }

  function closeReviewsModal() {
    reviewsModal.hidden = true;
    viewAllReviewsBtn.focus();
  }

  function renderModalReviews(filter) {
    filterTabs.forEach((tab) => {
      const isSelected = tab.dataset.filter === filter;
      tab.classList.toggle("is-active", isSelected);
      tab.setAttribute("aria-selected", String(isSelected));
    });

    const reviews = state.currentReport.reviews.filter((r) =>
      filter === "all" ? true : r.sentiment === filter
    );

    modalReviewsBody.innerHTML = "";
    if (!reviews.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state-note";
      empty.textContent = "No reviews match this sentiment filter.";
      modalReviewsBody.appendChild(empty);
      return;
    }

    reviews.forEach((review, idx) => {
      const card = buildReviewCard(review, idx, false);
      modalReviewsBody.appendChild(card);
    });
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  /* ------------------------------------------------------------------------
     Seasonal Atmospheric Canvas (Snow in Night Mode · Frost & Sun Motes in Light)
     ------------------------------------------------------------------------ */
  function createSnowController(canvas) {
    if (!canvas || !canvas.getContext) {
      return { setMode() {}, stop() {} };
    }
    const ctx = canvas.getContext("2d");
    let rafId = null;
    let width = 0;
    let height = 0;
    let flakes = [];
    let currentMode = "light";

    const buildFlakes = () => {
      const baseCount = Math.min(72, Math.max(32, Math.floor((window.innerWidth || 1200) / 20)));
      const count = currentMode === "dark" ? baseCount : Math.round(baseCount * 0.45);
      flakes = Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: currentMode === "dark" ? 1.0 + Math.random() * 2.1 : 0.9 + Math.random() * 1.4,
        vy: currentMode === "dark" ? 0.42 + Math.random() * 0.85 : 0.22 + Math.random() * 0.45,
        swayAmp: currentMode === "dark" ? 0.25 + Math.random() * 0.45 : 0.18 + Math.random() * 0.35,
        swaySpeed: 0.007 + Math.random() * 0.012,
        phase: Math.random() * Math.PI * 2,
        alpha: currentMode === "dark" ? 0.18 + Math.random() * 0.36 : 0.14 + Math.random() * 0.18,
        // Light mode blends cool winter frost motes and warm summer sunlight motes
        tint: idx % 2 === 0 ? "136, 184, 206" : "218, 162, 82"
      }));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth || 0;
      height = window.innerHeight || 0;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildFlakes();
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        f.phase += f.swaySpeed;
        f.y += f.vy;
        f.x += Math.sin(f.phase) * f.swayAmp;

        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width + 6) f.x = -6;
        if (f.x < -6) f.x = width + 6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle =
          currentMode === "dark"
            ? `rgba(255, 247, 236, ${f.alpha})`
            : `rgba(${f.tint}, ${f.alpha})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("resize", resize);

    return {
      setMode(mode) {
        currentMode = mode === "dark" ? "dark" : "light";
        if (prefersReducedMotion()) return;
        resize();
        if (rafId === null) {
          rafId = requestAnimationFrame(tick);
        }
      },
      stop() {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        ctx.clearRect(0, 0, width, height);
      }
    };
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    if (isDark) {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }

    try {
      localStorage.setItem("brandlens-theme", isDark ? "dark" : "light");
    } catch (_) {}

    if (themeToggleBtn) {
      themeToggleBtn.setAttribute("aria-pressed", String(isDark));
      themeToggleBtn.setAttribute(
        "aria-label",
        isDark ? "Switch to warm light mode" : "Switch to winter night mode"
      );
    }
    if (themeToggleLabel) {
      themeToggleLabel.textContent = isDark ? "Warm Light" : "Winter Night";
    }
    if (mobileThemeToggleBtn) {
      mobileThemeToggleBtn.setAttribute(
        "aria-label",
        isDark ? "Switch to warm light mode" : "Switch to winter night mode"
      );
    }

    if (snowController) {
      snowController.setMode(isDark ? "dark" : "light");
    }
  }

  function initThemeAndSnow() {
    snowController = createSnowController(snowCanvas);
    const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    applyTheme(current);

    const toggle = () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    };

    if (themeToggleBtn) themeToggleBtn.addEventListener("click", toggle);
    if (mobileThemeToggleBtn) mobileThemeToggleBtn.addEventListener("click", toggle);
  }

  /* ------------------------------------------------------------------------
     Input Field Animations & Popular Products Coming-and-Going Showcase
     ------------------------------------------------------------------------ */
  function syncInputState() {
    const hasValue = brandInput.value.trim().length > 0;
    if (inputClearBtn) {
      inputClearBtn.hidden = brandInput.value.length === 0;
    }
    analyzeBtn.classList.toggle("is-ready", hasValue);
  }

  function initInputMicroInteractions() {
    syncInputState();

    brandInput.addEventListener("input", () => {
      if (!formError.hidden) {
        formError.hidden = true;
      }
      syncInputState();

      if (brandInputWrap) {
        brandInputWrap.classList.add("is-typing");
        clearTimeout(typingPulseTimer);
        typingPulseTimer = setTimeout(() => {
          brandInputWrap.classList.remove("is-typing");
        }, 160);
      }
    });

    if (inputClearBtn) {
      inputClearBtn.addEventListener("click", () => {
        brandInput.value = "";
        formError.hidden = true;
        syncInputState();
        brandInput.focus();
      });
    }
  }

  function initPopularShowcase() {
    if (!popularChipsTrack) return;

    const waves = [
      ["Nothing", "Tata Nexon", "Zara Jeans", "Nike"],
      ["Punch.ev", "Patagonia", "Sony WH-1000XM5", "Stripe"],
      ["Nothing Phone 3", "OnePlus Nord 4", "Apple AirPods", "Notion"]
    ];

    let waveIdx = 0;
    let isPaused = false;

    const bindChipClicks = () => {
      popularChipsTrack.querySelectorAll(".quick-chip[data-brand]").forEach((chip) => {
        chip.addEventListener("click", () => {
          brandInput.value = chip.dataset.brand;
          formError.hidden = true;
          syncInputState();
          runDemoAnalysis(chip.dataset.brand);
        });
      });
    };

    const renderWave = (items, animate) => {
      popularChipsTrack.innerHTML = "";
      items.forEach((name, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = animate ? "quick-chip is-entering" : "quick-chip";
        btn.dataset.brand = name;
        btn.textContent = name;
        btn.style.setProperty("--chip-delay", `${idx * 55}ms`);
        popularChipsTrack.appendChild(btn);
      });
      bindChipClicks();
    };

    bindChipClicks();

    if (popularShowcase) {
      popularShowcase.addEventListener("mouseenter", () => {
        isPaused = true;
      });
      popularShowcase.addEventListener("mouseleave", () => {
        isPaused = false;
      });
      popularShowcase.addEventListener("focusin", () => {
        isPaused = true;
      });
      popularShowcase.addEventListener("focusout", () => {
        isPaused = false;
      });
    }

    setInterval(() => {
      if (isPaused || state.currentView !== "home" || state.isAnalyzing || prefersReducedMotion()) {
        return;
      }
      const currentChips = popularChipsTrack.querySelectorAll(".quick-chip");
      currentChips.forEach((chip, idx) => {
        chip.classList.remove("is-entering");
        chip.style.setProperty("--chip-delay", `${idx * 35}ms`);
        chip.classList.add("is-leaving");
      });

      setTimeout(() => {
        waveIdx = (waveIdx + 1) % waves.length;
        renderWave(waves[waveIdx], true);
      }, 280);
    }, 3800);
  }

  /* ------------------------------------------------------------------------
     Event Listeners & Initialization
     ------------------------------------------------------------------------ */
  function init() {
    // Seed initial history using normalized payloads
    state.history = ["Nothing", "Nike", "Patagonia", "Stripe"].map((b) =>
      normalizeReportData(getMockBrandReport(b, "6m"), "6m")
    );

    initThemeAndSnow();
    initInputMicroInteractions();
    initPopularShowcase();
    setupScrollObserver();
    observeScrollReveals(views.home);

    navTriggers.forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        switchView(trigger.dataset.nav);
      });
    });

    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener("click", () => {
        const isOpen = appShell.classList.toggle("is-mobile-nav-open");
        mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
      });
    }

    if (sidebarBackdrop) {
      sidebarBackdrop.addEventListener("click", closeMobileDrawer);
    }

    if (tabletCollapseBtn) {
      tabletCollapseBtn.addEventListener("click", () => {
        appShell.classList.toggle("is-sidebar-collapsed");
      });
    }

    analyzeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      runDemoAnalysis(brandInput.value);
    });

    backToHomeBtn.addEventListener("click", () => switchView("home"));

    periodSelect.addEventListener("change", async (e) => {
      state.currentPeriod = e.target.value;
      if (!state.currentReport) return;
      try {
        const updated = await analyzeBrand(state.currentBrandInput, state.currentPeriod);
        renderReport(updated);
      } catch (err) {
        formError.textContent = `Could not update period: ${err.message || "Request failed."}`;
        formError.hidden = false;
      }
    });

    downloadReportBtn.addEventListener("click", downloadCurrentReport);

    viewAllReviewsBtn.addEventListener("click", () => openReviewsModal("all"));
    closeModalBtn.addEventListener("click", closeReviewsModal);

    reviewsModal.addEventListener("click", (e) => {
      if (e.target === reviewsModal) {
        closeReviewsModal();
      }
    });

    filterTabs.forEach((tab) => {
      tab.addEventListener("click", () => renderModalReviews(tab.dataset.filter));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !reviewsModal.hidden) {
        closeReviewsModal();
      }
    });
  }

  window.analyzeBrand = analyzeBrand;
  window.renderReport = renderReport;
  window.normalizeReportData = normalizeReportData;

  init();
})();
