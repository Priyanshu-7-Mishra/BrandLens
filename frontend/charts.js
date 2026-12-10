/* ==========================================================================
   SVG Charts & Star Rating Renderers
   ========================================================================== */

const STAR_PATH =
  "M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z";

/**
 * Render a 5-star rating with partial fill support and sequential appear animation.
 */
function renderStarRating(container, rating, options = {}) {
  const { size = 20, animate = true, baseDelay = 0, stepDelay = 60 } = options;
  const uid = "star-" + Math.random().toString(36).slice(2, 8);
  container.innerHTML = "";
  container.setAttribute("aria-label", `${rating} out of 5 stars`);

  for (let i = 0; i < 5; i += 1) {
    const fillRatio = Math.max(0, Math.min(1, rating - i));
    const span = document.createElement("span");
    span.className = "star-item";
    span.style.setProperty("--star-delay", `${baseDelay + i * stepDelay}ms`);

    let svgMarkup = "";
    if (fillRatio >= 0.99) {
      svgMarkup = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}" fill="var(--rating-amber)"/></svg>`;
    } else if (fillRatio <= 0.01) {
      svgMarkup = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR_PATH}" fill="var(--star-empty)"/></svg>`;
    } else {
      const gradId = `${uid}-${i}`;
      const pct = Math.round(fillRatio * 100);
      svgMarkup = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
        <defs>
          <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="${pct}%" stop-color="var(--rating-amber)"/>
            <stop offset="${pct}%" stop-color="var(--star-empty)"/>
          </linearGradient>
        </defs>
        <path d="${STAR_PATH}" fill="url(#${gradId})"/>
      </svg>`;
    }

    span.innerHTML = svgMarkup;
    container.appendChild(span);

    if (animate) {
      requestAnimationFrame(() => {
        span.classList.add("is-visible");
      });
    } else {
      span.classList.add("is-visible");
    }
  }
}

/**
 * Animate the SVG Sentiment Donut Chart & matching legend proportion bars.
 */
function renderSentimentDonut(sentiment, reducedMotion = false) {
  const donutWrap = document.getElementById("sentimentDonutWrap");
  const posEl = document.getElementById("donutPos");
  const neuEl = document.getElementById("donutNeu");
  const negEl = document.getElementById("donutNeg");

  const barPos = document.getElementById("barPositive");
  const barNeu = document.getElementById("barNeutral");
  const barNeg = document.getElementById("barNegative");

  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { key: "positive", el: posEl, bar: barPos, pct: sentiment.positive, offsetRatio: 0 },
    { key: "neutral", el: neuEl, bar: barNeu, pct: sentiment.neutral, offsetRatio: sentiment.positive / 100 },
    {
      key: "negative",
      el: negEl,
      bar: barNeg,
      pct: sentiment.negative,
      offsetRatio: (sentiment.positive + sentiment.neutral) / 100
    }
  ];

  // Reset segments and bars to 0% before transitioning to final values
  segments.forEach(({ el, bar }) => {
    el.style.transition = "none";
    el.style.strokeDasharray = `0 ${circumference}`;
    el.style.strokeDashoffset = "0";
    if (bar) {
      bar.style.transition = "none";
      bar.style.width = "0%";
    }
  });

  // Force reflow so the 0% initial state is committed before animating
  void posEl.getBoundingClientRect();

  const applyFinal = () => {
    segments.forEach(({ el, bar, pct, offsetRatio }) => {
      el.style.transition = reducedMotion
        ? "none"
        : "stroke-dasharray 950ms cubic-bezier(0.25, 1, 0.4, 1), stroke-dashoffset 950ms cubic-bezier(0.25, 1, 0.4, 1), stroke-width 200ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease";
      const segLength = (pct / 100) * circumference;
      el.style.strokeDasharray = `${segLength} ${circumference}`;
      el.style.strokeDashoffset = `${-offsetRatio * circumference}`;

      if (bar) {
        bar.style.transition = reducedMotion ? "none" : "width 950ms cubic-bezier(0.25, 1, 0.4, 1)";
        bar.style.width = `${pct}%`;
      }
    });
  };

  if (reducedMotion) {
    applyFinal();
  } else {
    requestAnimationFrame(() => {
      requestAnimationFrame(applyFinal);
    });
  }

  // Bind interactive legend-to-donut hover emphasis once
  if (donutWrap && !donutWrap.dataset.hoverBound) {
    donutWrap.dataset.hoverBound = "true";
    const segmentMap = { positive: posEl, neutral: neuEl, negative: negEl };
    document.querySelectorAll(".legend-row[data-sentiment]").forEach((row) => {
      const key = row.dataset.sentiment;
      row.addEventListener("mouseenter", () => {
        donutWrap.classList.add("is-hovering");
        Object.entries(segmentMap).forEach(([segKey, segEl]) => {
          segEl.classList.toggle("is-emphasized", segKey === key);
        });
      });
      row.addEventListener("mouseleave", () => {
        donutWrap.classList.remove("is-hovering");
        Object.values(segmentMap).forEach((segEl) => segEl.classList.remove("is-emphasized"));
      });
    });
  }
}

/**
 * Build and animate the SVG Sentiment Trend Line Chart with area wash & smooth tooltip.
 */
function renderSentimentTrendChart(monthlyTrend, reducedMotion = false) {
  const svg = document.getElementById("trendChartSvg");
  const wrap = document.getElementById("trendChartWrap");
  const tooltip = document.getElementById("trendTooltip");
  if (!svg || !wrap || !tooltip) return;

  tooltip.hidden = true;
  svg.innerHTML = "";

  const width = 680;
  const height = 240;
  const pad = { top: 18, right: 20, bottom: 32, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const svgNS = "http://www.w3.org/2000/svg";
  const createEl = (tag, attrs = {}) => {
    const el = document.createElementNS(svgNS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  };

  // Soft vertical area gradient under positive line
  const defs = createEl("defs");
  const grad = createEl("linearGradient", {
    id: "posAreaGrad",
    x1: "0%",
    y1: "0%",
    x2: "0%",
    y2: "100%"
  });
  grad.appendChild(createEl("stop", { offset: "0%", "stop-color": "#3B8A67", "stop-opacity": "0.14" }));
  grad.appendChild(createEl("stop", { offset: "100%", "stop-color": "#3B8A67", "stop-opacity": "0" }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Horizontal grid lines (0%, 25%, 50%, 75%, 100%)
  [0, 25, 50, 75, 100].forEach((val) => {
    const y = pad.top + plotH - (val / 100) * plotH;
    svg.appendChild(
      createEl("line", {
        x1: pad.left,
        y1: y,
        x2: width - pad.right,
        y2: y,
        class: "trend-grid-line"
      })
    );
    const label = createEl("text", {
      x: pad.left - 10,
      y: y + 4,
      "text-anchor": "end",
      class: "trend-axis-label"
    });
    label.textContent = `${val}%`;
    svg.appendChild(label);
  });

  const count = monthlyTrend.length;
  const xForIndex = (idx) => {
    if (count <= 1) return pad.left + plotW / 2;
    return pad.left + (idx / (count - 1)) * plotW;
  };
  const yForValue = (val) => pad.top + plotH - (val / 100) * plotH;

  // Month labels on X-axis
  monthlyTrend.forEach((item, idx) => {
    const label = createEl("text", {
      x: xForIndex(idx),
      y: height - 8,
      "text-anchor": "middle",
      class: "trend-axis-label"
    });
    label.textContent = item.month;
    svg.appendChild(label);
  });

  // Positive gradient area fill
  if (count > 1) {
    const baseY = pad.top + plotH;
    const linePts = monthlyTrend.map((d, idx) => `${xForIndex(idx).toFixed(1)},${yForValue(d.positive).toFixed(1)}`);
    const areaPathData = `M ${xForIndex(0).toFixed(1)},${baseY.toFixed(1)} L ${linePts.join(" L ")} L ${xForIndex(
      count - 1
    ).toFixed(1)},${baseY.toFixed(1)} Z`;

    const areaEl = createEl("path", {
      d: areaPathData,
      fill: "url(#posAreaGrad)",
      class: "trend-area"
    });
    svg.appendChild(areaEl);
    if (reducedMotion) {
      areaEl.classList.add("is-visible");
    } else {
      requestAnimationFrame(() => areaEl.classList.add("is-visible"));
    }
  }

  // Vertical hover guide line
  const guideLine = createEl("line", {
    x1: pad.left,
    y1: pad.top,
    x2: pad.left,
    y2: pad.top + plotH,
    class: "trend-hover-guide"
  });
  svg.appendChild(guideLine);

  const seriesConfig = [
    { key: "positive", label: "Positive", color: "var(--sentiment-positive)", className: "trend-line--positive" },
    { key: "neutral", label: "Neutral", color: "var(--sentiment-neutral)", className: "trend-line--neutral" },
    { key: "negative", label: "Negative", color: "var(--sentiment-negative)", className: "trend-line--negative" }
  ];

  const pointGroups = [];
  const haloGroups = [];

  seriesConfig.forEach((series, seriesIdx) => {
    const points = monthlyTrend.map((d, idx) => `${xForIndex(idx).toFixed(1)},${yForValue(d[series.key]).toFixed(1)}`);
    const pathData = `M ${points.join(" L ")}`;

    const pathEl = createEl("path", {
      d: pathData,
      class: `trend-line ${series.className}`
    });
    svg.appendChild(pathEl);

    const pathLen = pathEl.getTotalLength();
    if (!reducedMotion) {
      pathEl.style.strokeDasharray = String(pathLen);
      pathEl.style.strokeDashoffset = String(pathLen);
      pathEl.style.transition = `stroke-dashoffset 920ms cubic-bezier(0.25, 1, 0.4, 1) ${seriesIdx * 85}ms`;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          pathEl.style.strokeDashoffset = "0";
        });
      });
    }

    const halos = [];
    const circles = monthlyTrend.map((d, idx) => {
      const cx = xForIndex(idx);
      const cy = yForValue(d[series.key]);

      const halo = createEl("circle", {
        cx,
        cy,
        r: 9,
        fill: series.color,
        "fill-opacity": "0.16",
        class: "trend-halo"
      });
      svg.appendChild(halo);
      halos.push(halo);

      const circle = createEl("circle", {
        cx,
        cy,
        r: 4,
        fill: "var(--bg-surface)",
        stroke: series.color,
        "stroke-width": 2.3,
        class: "trend-point"
      });
      svg.appendChild(circle);

      if (reducedMotion) {
        circle.classList.add("is-visible");
      } else {
        setTimeout(() => {
          circle.classList.add("is-visible");
        }, 400 + idx * 60);
      }
      return circle;
    });

    pointGroups.push(circles);
    haloGroups.push(halos);
  });

  // Invisible hit columns for smooth hover tooltip per month
  const sliceW = count > 1 ? plotW / (count - 1) : plotW;

  const showTooltip = (idx) => {
    const item = monthlyTrend[idx];
    const cx = xForIndex(idx);

    guideLine.setAttribute("x1", String(cx));
    guideLine.setAttribute("x2", String(cx));
    guideLine.classList.add("is-active");

    pointGroups.forEach((group) => {
      group.forEach((c, cIdx) => c.setAttribute("r", cIdx === idx ? "5.4" : "4"));
    });
    haloGroups.forEach((group) => {
      group.forEach((h, hIdx) => h.classList.toggle("is-active", hIdx === idx));
    });

    tooltip.innerHTML = `
      <div class="tooltip-month">${item.month}</div>
      <div class="tooltip-row">
        <span class="tooltip-key"><i class="legend-dot legend-dot--positive"></i>Positive</span>
        <strong>${item.positive}%</strong>
      </div>
      <div class="tooltip-row">
        <span class="tooltip-key"><i class="legend-dot legend-dot--neutral"></i>Neutral</span>
        <strong>${item.neutral}%</strong>
      </div>
      <div class="tooltip-row">
        <span class="tooltip-key"><i class="legend-dot legend-dot--negative"></i>Negative</span>
        <strong>${item.negative}%</strong>
      </div>
    `;

    const leftPct = (cx / width) * 100;
    const clampedLeft = Math.min(86, Math.max(14, leftPct));
    const topAnchor = Math.max(38, yForValue(item.positive) - 12);

    tooltip.style.left = `${clampedLeft}%`;
    tooltip.style.top = `${(topAnchor / height) * 100}%`;
    tooltip.hidden = false;
  };

  const hideTooltip = () => {
    guideLine.classList.remove("is-active");
    pointGroups.forEach((group) => {
      group.forEach((c) => c.setAttribute("r", "4"));
    });
    haloGroups.forEach((group) => {
      group.forEach((h) => h.classList.remove("is-active"));
    });
    tooltip.hidden = true;
  };

  monthlyTrend.forEach((item, idx) => {
    const cx = xForIndex(idx);
    const rectX = Math.max(pad.left, cx - sliceW / 2);
    const rectRight = Math.min(width - pad.right, cx + sliceW / 2);

    const hitRect = createEl("rect", {
      x: rectX,
      y: pad.top,
      width: Math.max(24, rectRight - rectX),
      height: plotH,
      fill: "transparent",
      tabindex: "0",
      "aria-label": `${item.month}: ${item.positive}% positive, ${item.neutral}% neutral, ${item.negative}% negative`
    });

    hitRect.addEventListener("mouseenter", () => showTooltip(idx));
    hitRect.addEventListener("focus", () => showTooltip(idx));
    hitRect.addEventListener("click", () => showTooltip(idx));
    hitRect.addEventListener("blur", hideTooltip);
    svg.appendChild(hitRect);
  });

  svg.addEventListener("mouseleave", hideTooltip);
}
