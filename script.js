// Aarambh Agency — Meta Ads Landing Page Vanilla JS

// 1. CONFIGURATION PLACEHOLDERS
const WHATSAPP_NUMBER = "917016160667";
const FORM_ENDPOINT = "/api/lead";
const META_PIXEL_ID = "1740121744339013";
const PORTFOLIO_URL = "https://instagram.com/aarambhagency";
const TRUST_LINE_TEXT = "";

const GOOGLE_RATING = "4.5";
const GOOGLE_REVIEW_COUNT = "80+";
const SLOTS_LEFT = 2;
const GOOGLE_REVIEWS_URL = "https://g.page/r/CXaL0WOpWoEKEBM";
const GOOGLE_WRITE_REVIEW_URL = "https://g.page/r/CXaL0WOpWoEKEBM/review";

const $ = (id) => document.getElementById(id);

// 2. OUR WORK PORTFOLIO ITEMS
const CLIENT_REELS = [
  { n: "01", niche: "Healthcare", title: "" },
  { n: "02", niche: "Real Estate", title: "" },
  { n: "03", niche: "Finance & Investing", title: "" },
  { n: "04", niche: "Finance & Investing", title: "" }
];

const CLIENT_SITES = [
  { name: "Shiv Native", tag: "Real Estate", url: "https://shine-native-real-estate.netlify.app/" },
  { name: "Artisian Print Co", tag: "Print & Package", url: "https://artisian-print-co.netlify.app/" },
  { name: "Bilnath Health Care", tag: "Ayurvedic", url: "https://bilnathhealthcare.netlify.app/" }
];

const CLIENT_SOCIALS = [
  { name: "Ziddi Trader", handle: "zidditrader_", url: "https://www.instagram.com/zidditrader_", avatar: "" },
  { name: "Fynest Media co.", handle: "fynest_media", url: "https://www.instagram.com/fynest_media", avatar: "" },
  { name: "Nivaas Properties", handle: "nivaasproperties.in", url: "https://www.instagram.com/nivaasproperties.in", avatar: "" },
  { name: "Prachin Holistic Care", handle: "prachin_holistic_care", url: "https://www.instagram.com/prachin_holistic_care", avatar: "" }
];

// 3. TRACKING HELPERS
const hasPixel = () => typeof fbq === "function" && META_PIXEL_ID && META_PIXEL_ID !== "YOUR_META_PIXEL_ID_HERE";

// Pixel init + PageView now live in the <head> of index.html.
// The Lead event is fired on thank-you.html only.
function initMetaPixel() {}

function fireLeadPixel(eventName, extra = {}) {
  // WhatsApp clicks tracked as "Contact" (not "Lead") so Lead = thank-you page only
  if (hasPixel()) fbq("track", "Contact", { event_source: eventName, page_url: window.location.href, ...extra });
}

function getCookie(name) {
  const m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : "";
}

function buildWhatsAppUrl(msg) {
  const phone = WHATSAPP_NUMBER.replace(/\D/g, "");
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg || "Hi Aarambh Agency, I would like to book a free call about AI chatbots and lead automation for my business.")}`;
}

// 4. MULTI-STEP FORM ENGINE (9 Steps)
let isSubmittingLead = false;
let sessionLeadIdFallback = "";
let lastPartialSentFallback = "";

function getLeadId() {
  try {
    const existing = sessionStorage.getItem("aarambh_lead_id");
    if (existing) return existing;
    const created = "pl_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem("aarambh_lead_id", created);
    return created;
  } catch (err) {
    if (!sessionLeadIdFallback) {
      sessionLeadIdFallback = "pl_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
    }
    return sessionLeadIdFallback;
  }
}

function hasValidFormEndpoint() {
  return (
    typeof FORM_ENDPOINT === "string" &&
    FORM_ENDPOINT.trim() !== "" &&
    !FORM_ENDPOINT.includes("YOUR_ENDPOINT_HERE")
  );
}

function applyLeadTrackingFields(target, params) {
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"].forEach((k) => {
    target[k] = params.get(k) || (k === "utm_source" ? "direct" : "none");
  });
  target.fbp = getCookie("_fbp");
  target.fbc = getCookie("_fbc") || (params.get("fbclid") ? "fb.1." + Date.now() + "." + params.get("fbclid") : "");
  target.user_agent = navigator.userAgent;
  try { target.external_id = localStorage.getItem("aarambh_xid") || ""; } catch (err) {}
}

function initLeadForm(root) {
  if (!root) return;
  const TOTAL = 9;
  let current = 1;
  let autoAdvanceTimer = null;
  const answers = {};
  const formLocation = root.getAttribute("data-form") || "main";

  const form = root.querySelector("form.multi-step-form");
  const stepInd = root.querySelector(".step-indicator");
  const progBar = root.querySelector(".progress-bar");
  const progTrack = root.querySelector(".progress-track");
  const btnBack = root.querySelector(".btn-back");
  const btnSubmit = root.querySelector(".btn-submit");
  const btnNext1 = root.querySelector('[data-next="2"]');
  const btnNext2 = root.querySelector('[data-next="3"]');
  const btnNext3 = root.querySelector('[data-next="4"]');
  if (!form) return;

  const hp = root.querySelector('input[name="company_fax_hp"]');
  const nameInp = root.querySelector('input[name="full_name"]');
  const bizNameCityInp = root.querySelector('input[name="business_name_city"]');
  const phoneInp = root.querySelector('input[name="whatsapp_number"]');
  const emailInp = root.querySelector('input[name="email"]');
  const webInp = root.querySelector('input[name="website_or_instagram"]');

  const errName = root.querySelector('[data-error="full_name"]');
  const errBizType = root.querySelector('[data-error="business_type"]');
  const errBizNameCity = root.querySelector('[data-error="business_name_city"]');
  const errPhone = root.querySelector('[data-error="whatsapp_number"]');
  const errEmail = root.querySelector('[data-error="email"]');
  const namePlaceholders = root.querySelectorAll(".js-lead-name");

  function getFirstName() {
    const raw = (answers.full_name || (nameInp ? nameInp.value : "")).trim();
    return raw ? raw.split(/\s+/)[0] : "there";
  }

  function updateUI() {
    for (let i = 1; i <= TOTAL; i++) {
      const el = root.querySelector(`.form-step[data-step="${i}"]`);
      if (el) el.classList.toggle("active", i === current);
    }
    const firstName = getFirstName();
    namePlaceholders.forEach((el) => {
      el.textContent = firstName;
    });
    const pct = Math.round((current / TOTAL) * 100);
    if (stepInd) stepInd.textContent = `Step ${current} of ${TOTAL}`;
    if (progBar) progBar.style.width = `${pct}%`;
    if (progTrack) progTrack.setAttribute("aria-valuenow", String(pct));
    if (btnBack) btnBack.style.display = current > 1 ? "inline-flex" : "none";
  }

  function validateName(shouldFocus = true) {
    const nameVal = nameInp ? nameInp.value.trim() : "";
    if (!nameVal || nameVal.length < 2) {
      if (errName) errName.textContent = "Please enter your full name.";
      if (shouldFocus && nameInp) nameInp.focus();
      return false;
    }
    answers.full_name = nameVal;
    if (errName) errName.textContent = "";
    return true;
  }

  function validateBusinessType() {
    if (!answers.business_type) {
      if (errBizType) errBizType.textContent = "Please select your business type.";
      return false;
    }
    if (errBizType) errBizType.textContent = "";
    return true;
  }

  function validateBusinessNameCity(shouldFocus = true) {
    const val = bizNameCityInp ? bizNameCityInp.value.trim() : "";
    if (!val || val.length < 2) {
      if (errBizNameCity) errBizNameCity.textContent = "Please enter your business name and city.";
      if (shouldFocus && bizNameCityInp) bizNameCityInp.focus();
      return false;
    }
    answers.business_name_city = val;
    if (errBizNameCity) errBizNameCity.textContent = "";
    return true;
  }

  function validatePhone(shouldFocus = true) {
    const phoneVal = phoneInp ? phoneInp.value.trim() : "";
    if (!/^[6-9]\d{9}$/.test(phoneVal)) {
      if (errPhone) errPhone.textContent = "Please enter a valid 10-digit Indian WhatsApp number.";
      if (shouldFocus && phoneInp) phoneInp.focus();
      return false;
    }
    answers.whatsapp_number = phoneVal;
    if (errPhone) errPhone.textContent = "";
    return true;
  }

  function validateEmail(shouldFocus = true) {
    const v = emailInp ? emailInp.value.trim().toLowerCase() : "";
    if (!v) {
      answers.email = "";
      if (errEmail) errEmail.textContent = "";
      return true;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
      if (errEmail) errEmail.textContent = "Please enter a valid email address, or leave it empty.";
      if (shouldFocus && emailInp) emailInp.focus();
      return false;
    }
    answers.email = v;
    if (errEmail) errEmail.textContent = "";
    return true;
  }

  function sendPartialLead() {
    if (!hasValidFormEndpoint()) return;

    const dedupeKey = JSON.stringify({
      full_name: answers.full_name,
      whatsapp_number: answers.whatsapp_number
    });
    let lastSent = lastPartialSentFallback;
    try {
      lastSent = sessionStorage.getItem("aarambh_partial_sent") || lastPartialSentFallback;
    } catch (err) {}
    if (lastSent === dedupeKey) return;

    lastPartialSentFallback = dedupeKey;
    try {
      sessionStorage.setItem("aarambh_partial_sent", dedupeKey);
    } catch (err) {}

    const params = new URLSearchParams(window.location.search);
    const partialPayload = {
      lead_stage: "partial",
      lead_id: getLeadId(),
      full_name: answers.full_name,
      whatsapp_number: "+91" + answers.whatsapp_number,
      form_location: formLocation,
      page_url: window.location.href,
      submitted_at: "",
      company_fax_hp: hp ? hp.value : ""
    };
    applyLeadTrackingFields(partialPayload, params);

    try {
      fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(partialPayload),
        keepalive: true
      }).catch(() => {});
    } catch (err) {}
  }

  if (btnNext1) {
    btnNext1.onclick = () => {
      if (validateName()) {
        current = 2;
        updateUI();
        if (phoneInp) phoneInp.focus();
      }
    };
  }

  if (btnNext2) {
    btnNext2.onclick = () => {
      if (!validateName(false)) {
        current = 1;
        updateUI();
        if (nameInp) nameInp.focus();
        return;
      }
      if (validatePhone()) {
        sendPartialLead();
        current = 3;
        updateUI();
      }
    };
  }

  if (btnNext3) {
    btnNext3.onclick = () => {
      const bizTypeOk = validateBusinessType();
      const bizNameOk = validateBusinessNameCity(bizTypeOk);
      if (bizTypeOk && bizNameOk) {
        current = 4;
        updateUI();
      }
    };
  }

  if (nameInp) {
    nameInp.oninput = () => { if (errName) errName.textContent = ""; };
    nameInp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (btnNext1) btnNext1.click();
      }
    });
  }

  if (bizNameCityInp) {
    bizNameCityInp.oninput = () => { if (errBizNameCity) errBizNameCity.textContent = ""; };
    bizNameCityInp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (btnNext3) btnNext3.click();
      }
    });
  }

  if (phoneInp) {
    phoneInp.oninput = () => {
      phoneInp.value = phoneInp.value.replace(/\D/g, "").slice(0, 10);
      if (errPhone) errPhone.textContent = "";
    };
    phoneInp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (btnNext2) btnNext2.click();
      }
    });
  }

  if (emailInp) {
    emailInp.oninput = () => { if (errEmail) errEmail.textContent = ""; };
  }

  [nameInp, bizNameCityInp, phoneInp, emailInp, webInp].forEach((inp) => {
    if (inp) {
      inp.addEventListener("focus", () => {
        if (inp.dataset.skipFocusScroll) return;
        setTimeout(() => inp.scrollIntoView({ behavior: "smooth", block: "center" }), 300);
      });
    }
  });

  root.querySelectorAll(".btn-option").forEach((btn) => {
    btn.onclick = () => {
      const name = btn.getAttribute("data-name");
      const val = btn.getAttribute("data-value");
      if (!name || !val) return;
      answers[name] = val;

      btn.closest(".options-grid").querySelectorAll(".btn-option").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");

      const errEl = root.querySelector(`[data-error="${name}"]`);
      if (errEl) errEl.textContent = "";

      if (btn.getAttribute("data-no-auto") === "true" || btn.getAttribute("data-last-step") === "true") {
        return;
      }

      const stepEl = btn.closest(".form-step");
      const btnStep = stepEl ? Number(stepEl.getAttribute("data-step")) : current;
      if (autoAdvanceTimer) clearTimeout(autoAdvanceTimer);
      autoAdvanceTimer = setTimeout(() => {
        if (current === btnStep && current < TOTAL) {
          current++;
          updateUI();
          if (current === TOTAL && emailInp) emailInp.focus();
        }
      }, 180);
    };
  });

  if (btnBack) {
    btnBack.onclick = () => {
      if (autoAdvanceTimer) {
        clearTimeout(autoAdvanceTimer);
        autoAdvanceTimer = null;
      }
      if (current > 1) {
        current--;
        updateUI();
      }
    };
  }

  form.onsubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingLead) return;

    if (hp && hp.value.trim() !== "") {
      window.location.href = "thank-you.html";
      return;
    }

    if (!validateName(false)) {
      current = 1;
      updateUI();
      if (nameInp) nameInp.focus();
      return;
    }

    if (!validatePhone(false)) {
      current = 2;
      updateUI();
      if (phoneInp) phoneInp.focus();
      return;
    }

    const bizTypeOk = validateBusinessType();
    const bizNameOk = validateBusinessNameCity(false);
    if (!bizTypeOk || !bizNameOk) {
      current = 3;
      updateUI();
      if (bizTypeOk && !bizNameOk && bizNameCityInp) bizNameCityInp.focus();
      return;
    }

    if (!answers.ads_situation) {
      current = 4;
      updateUI();
      return;
    }

    if (!answers.main_goal) {
      current = 5;
      updateUI();
      return;
    }

    if (!answers.ad_budget) {
      current = 6;
      updateUI();
      return;
    }

    if (!answers.start_timing) {
      current = 7;
      updateUI();
      return;
    }

    if (!answers.decision_maker) {
      current = 8;
      updateUI();
      return;
    }

    if (!validateEmail(false)) {
      current = 9;
      updateUI();
      if (emailInp) emailInp.focus();
      return;
    }

    answers.website_or_instagram = webInp ? webInp.value.trim() : "";

    isSubmittingLead = true;
    document.querySelectorAll(".lead-form .btn-submit").forEach((b) => {
      b.disabled = true;
    });
    if (btnSubmit) {
      btnSubmit.classList.add("loading");
    }

    const leadPriority = (answers.ad_budget && answers.ad_budget !== "Under ₹15,000") ? "high" : "low";

    const params = new URLSearchParams(window.location.search);
    const payload = {
      ...answers,
      lead_id: getLeadId(),
      lead_stage: "complete",
      lead_priority: leadPriority,
      form_location: formLocation,
      page_url: window.location.href,
      submitted_at: new Date().toISOString()
    };
    payload.whatsapp_number = "+91" + payload.whatsapp_number;

    // Same event_id goes to the server (CAPI via Apps Script) and to the Pixel on thank-you.html,
    // so Meta counts one lead instead of two.
    const eventId = "lead_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
    payload.event_id = eventId;
    applyLeadTrackingFields(payload, params);

    async function sendLead() {
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 12000) : null;
      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
          signal: controller ? controller.signal : undefined
        });
        return res.ok;
      } catch (err) {
        console.error("Submission failed:", err);
        return false;
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    }

    const hasValidEndpoint = hasValidFormEndpoint();

    let submitted = false;
    if (hasValidEndpoint) {
      submitted = await sendLead();
      if (!submitted) {
        await new Promise((r) => setTimeout(r, 1500));
        submitted = await sendLead();
      }
    }

    try {
      if (submitted) {
        sessionStorage.removeItem("aarambh_pending_lead");
      } else {
        const summary = [
          ["Name", answers.full_name],
          ["Business type", answers.business_type],
          ["Business name & city", answers.business_name_city],
          ["Meta ads situation", answers.ads_situation],
          ["Main goal", answers.main_goal],
          ["Monthly ad budget", answers.ad_budget],
          ["Start timing", answers.start_timing],
          ["Decision maker", answers.decision_maker],
          ["WhatsApp", "+91" + answers.whatsapp_number],
          ["Email", answers.email],
          ["Instagram / Website", answers.website_or_instagram]
        ]
          .filter(([, val]) => val && String(val).trim() !== "")
          .map(([label, val]) => `• ${label}: ${val}`)
          .join("\n");
        sessionStorage.setItem("aarambh_pending_lead", summary);
      }
    } catch (err) {}

    if (submitted) {
      // Lead event is fired on thank-you.html (avoids double counting)
      try {
        sessionStorage.setItem("aarambh_lead_priority", leadPriority);
        sessionStorage.setItem("aarambh_lead_event_id", eventId);
        sessionStorage.setItem("aarambh_lead_name", (answers.full_name || "").trim().split(/\s+/)[0] || "");
        const nm = (answers.full_name || "").trim().toLowerCase().split(/\s+/);
        sessionStorage.setItem("aarambh_am", JSON.stringify({
          ph: "91" + answers.whatsapp_number,
          em: answers.email || "",
          fn: nm[0] || "",
          ln: nm.length > 1 ? nm[nm.length - 1] : ""
        }));
      } catch (err) {}
    }
    window.location.href = `thank-you.html?niche=${encodeURIComponent(answers.business_type || "business")}`;
  };

  updateUI();
}

document.querySelectorAll(".lead-form").forEach(initLeadForm);

document.querySelectorAll(".form-wa-direct-btn").forEach((btn) => {
  const loc = btn.getAttribute("data-form-location") || (btn.id.startsWith("top-") ? "top" : "main");
  btn.href = buildWhatsAppUrl();
  btn.onclick = () => fireLeadPixel("WhatsApp_FormDirect_Click", { form_location: loc });
});

// 5. OUR WORK CAROUSEL & TABS
(function initWork() {
  document.querySelectorAll(".tab-container").forEach((container) => {
    const tabs = [...container.querySelectorAll(".tab-btn")];
    const panels = container.querySelectorAll(".tab-panel");

    tabs.forEach((tab, index) => {
      tab.onclick = () => {
        const active = tab.getAttribute("data-tab");
        tabs.forEach((t) => {
          const match = t === tab;
          t.classList.toggle("active", match);
          t.setAttribute("aria-selected", match ? "true" : "false");
          t.tabIndex = match ? 0 : -1;
        });
        panels.forEach((p) => {
          const match = p.id === `panel-${active}`;
          p.classList.toggle("active", match);
          p.hidden = !match;
        });

        if (active !== "hl-reels" && active !== "reels") {
          pauseAllReelPreviews();
        } else if (typeof checkVisibleReelPreviews === "function") {
          checkVisibleReelPreviews();
        }

        const workCtaBtn = $("work-cta-btn");
        const portfolioLink = $("portfolio-link");
        if (workCtaBtn && container.closest("#work")) {
          workCtaBtn.textContent = "Book My Free Call";
        }
        if (portfolioLink && container.closest("#work")) {
          portfolioLink.style.display = (active === "websites" || active === "social") ? "none" : "";
        }

        const generalCta = container.closest(".highlights-block")?.querySelector(".section-cta-wrap");
        if (generalCta) {
          generalCta.style.display = (active === "hl-social") ? "none" : "";
        }
      };

      tab.onkeydown = (e) => {
        let idx = null;
        if (e.key === "ArrowRight") idx = (index + 1) % tabs.length;
        if (e.key === "ArrowLeft") idx = (index - 1 + tabs.length) % tabs.length;
        if (idx !== null) {
          e.preventDefault();
          tabs[idx].focus();
          tabs[idx].click();
        }
      };
    });
  });
})();

// 6. LIGHTBOX MODAL & REELS PLAYER
const lightbox = $("lightbox-modal");
const lightboxBody = $("lightbox-body");
const lightboxCaption = $("lightbox-caption");
const lightboxClose = $("lightbox-close");
const lightboxBackdrop = $("lightbox-backdrop");

// REELS COLLECTION (Our Highlights: 10 fixed 9:16 reels)
const REELS = [
  { n: "01", title: "", niche: "" },
  { n: "02", title: "", niche: "" },
  { n: "03", title: "", niche: "" },
  { n: "04", title: "", niche: "" },
  { n: "05", title: "", niche: "" },
  { n: "06", title: "", niche: "" },
  { n: "07", title: "", niche: "" },
  { n: "08", title: "", niche: "" },
  { n: "09", title: "", niche: "" },
  { n: "10", title: "", niche: "" }
];

const activeReelPreviews = new Set();
const MAX_CONCURRENT_REEL_PREVIEWS = 4;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function pauseReelPreview(video) {
  if (!video) return;
  video.pause();
  activeReelPreviews.delete(video);
  const card = video.closest(".reel-card");
  if (card) card.classList.remove("playing");
}

function playReelPreview(video) {
  if (prefersReducedMotion) return;
  if (activeReelPreviews.size >= MAX_CONCURRENT_REEL_PREVIEWS) return;
  if (!video.src && video.dataset.src) {
    video.src = video.dataset.src;
    video.load();
  }
  const playPromise = video.play();
  if (playPromise !== undefined) {
    playPromise.then(() => {
      activeReelPreviews.add(video);
      const card = video.closest(".reel-card");
      if (card) card.classList.add("playing");
    }).catch(() => {
      activeReelPreviews.delete(video);
      const card = video.closest(".reel-card");
      if (card) card.classList.remove("playing");
    });
  }
}

function pauseAllReelPreviews() {
  activeReelPreviews.forEach((v) => {
    v.pause();
    const card = v.closest(".reel-card");
    if (card) card.classList.remove("playing");
  });
  activeReelPreviews.clear();
}

function openReelLightbox(item) {
  if (!lightbox || !lightboxBody) return;
  pauseAllReelPreviews();

  const dialog = lightbox.querySelector(".lightbox-dialog");
  if (dialog) dialog.classList.add("reel-dialog");

  const prefix = item.prefix || "reel";
  const fullSrc = `assets/reels/${prefix}${item.n}-full.mp4`;
  lightboxBody.innerHTML = `<video src="${fullSrc}" controls autoplay playsinline class="lightbox-media reel-full-media"></video>`;

  if (lightboxCaption) {
    const hasTitle = Boolean(item.title && item.title.trim() !== "");
    const hasNiche = Boolean(item.niche && item.niche.trim() !== "");
    if (hasTitle || hasNiche) {
      const parts = [];
      if (hasTitle) parts.push(`<strong>${item.title}</strong>`);
      if (hasNiche) parts.push(`<span>${item.niche}</span>`);
      lightboxCaption.innerHTML = parts.join(" · ");
      lightboxCaption.style.display = "block";
    } else {
      lightboxCaption.innerHTML = "";
      lightboxCaption.style.display = "none";
    }
  }

  lightbox.hidden = false;
  document.body.style.overflow = "hidden";

  const fullVideo = lightboxBody.querySelector("video");
  if (fullVideo) {
    fullVideo.muted = false;
    fullVideo.play().catch(() => {});
  }
}

function openLightbox(item) {
  if (!lightbox || !lightboxBody) return;
  pauseAllReelPreviews();

  const dialog = lightbox.querySelector(".lightbox-dialog");
  if (dialog) dialog.classList.remove("reel-dialog");
  if (lightboxCaption) lightboxCaption.style.display = "block";

  const isVideo = item.type === "video" || (item.media && item.media.endsWith(".mp4"));
  lightboxBody.innerHTML = isVideo
    ? `<video src="${item.media}" controls autoplay playsinline class="lightbox-media"></video>`
    : `<img src="${item.media}" alt="${item.desc || 'Preview'}" class="lightbox-media" onerror="this.parentElement.innerHTML='<div class=\\'lightbox-error\\'><strong>${item.tag}</strong><p>${item.desc}</p></div>'">`;

  if (lightboxCaption) {
    lightboxCaption.innerHTML = `<strong>${item.tag || ''}</strong>: ${item.desc || ''} &nbsp;·&nbsp; <span class="lightbox-res">${item.result || ''}</span>`;
  }
  lightbox.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeLightbox() {
  if (!lightbox) return;
  const activeVid = lightboxBody ? lightboxBody.querySelector("video") : null;
  if (activeVid) {
    activeVid.pause();
    activeVid.currentTime = 0;
    activeVid.src = "";
  }
  lightbox.hidden = true;
  if (lightboxBody) lightboxBody.innerHTML = "";
  const dialog = lightbox.querySelector(".lightbox-dialog");
  if (dialog) dialog.classList.remove("reel-dialog");
  if (lightboxCaption) lightboxCaption.style.display = "block";
  document.body.style.overflow = "";

  const reelsPanel = $("panel-hl-reels");
  if (reelsPanel && !reelsPanel.hidden && typeof checkVisibleReelPreviews === "function") {
    checkVisibleReelPreviews();
  }
}

let checkVisibleReelPreviews = () => {};

function setupReelsCarousel({ track, dotsContainer, btnPrev, btnNext, items, prefix = "reel" }) {
  if (!track) return;

  track.innerHTML = "";
  if (dotsContainer) dotsContainer.innerHTML = "";

  items.forEach((item, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "reel-card";
    card.setAttribute("aria-label", `Play Reel ${item.n}`);
    card.setAttribute("data-n", item.n);
    card.setAttribute("data-index", String(index));

    const hasTitle = Boolean(item.title && item.title.trim() !== "");
    const hasNiche = Boolean(item.niche && item.niche.trim() !== "");

    const overlayHtml = (hasTitle || hasNiche)
      ? `<div class="reel-overlay">
          ${hasTitle ? `<div class="reel-title">${item.title}</div>` : ""}
          ${hasNiche ? `<div class="reel-niche">${item.niche}</div>` : ""}
        </div>`
      : "";

    card.innerHTML = `
      <img src="assets/reels/${prefix}${item.n}-poster.webp" alt="Reel ${item.n} thumbnail" class="reel-poster" loading="lazy" width="240" height="427">
      <video class="reel-video" muted loop playsinline preload="none" poster="assets/reels/${prefix}${item.n}-poster.webp" data-src="assets/reels/${prefix}${item.n}-preview.mp4"></video>
      <div class="reel-play-badge" aria-hidden="true">
        <span class="reel-play-icon">▶</span>
      </div>
      ${overlayHtml}
    `;

    card.addEventListener("click", () => {
      openReelLightbox({ ...item, prefix });
    });

    track.appendChild(card);

    if (dotsContainer) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = `reel-dot${index === 0 ? " active" : ""}`;
      dot.setAttribute("aria-label", `Go to reel ${item.n}`);
      dot.addEventListener("click", () => {
        card.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
      });
      dotsContainer.appendChild(dot);
    }
  });

  if (btnPrev) {
    btnPrev.addEventListener("click", () => {
      const cardWidth = track.querySelector(".reel-card")?.offsetWidth || 240;
      track.scrollBy({ left: -(cardWidth + 14) * 2, behavior: "smooth" });
    });
  }

  if (btnNext) {
    btnNext.addEventListener("click", () => {
      const cardWidth = track.querySelector(".reel-card")?.offsetWidth || 240;
      track.scrollBy({ left: (cardWidth + 14) * 2, behavior: "smooth" });
    });
  }

  function updateActiveDot() {
    if (!dotsContainer) return;
    const cards = [...track.querySelectorAll(".reel-card")];
    const trackRect = track.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;
    let closestIndex = 0;
    let minDistance = Infinity;

    cards.forEach((card, idx) => {
      const rect = card.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const dist = Math.abs(trackCenter - cardCenter);
      if (dist < minDistance) {
        minDistance = dist;
        closestIndex = idx;
      }
    });

    const dots = dotsContainer.querySelectorAll(".reel-dot");
    dots.forEach((dot, idx) => {
      dot.classList.toggle("active", idx === closestIndex);
    });
  }

  function updateNavButtons() {
    if (!btnPrev || !btnNext) return;
    btnPrev.disabled = track.scrollLeft <= 5;
    btnNext.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 5;
  }

  let scrollRaf;
  track.addEventListener("scroll", () => {
    if (scrollRaf) cancelAnimationFrame(scrollRaf);
    scrollRaf = requestAnimationFrame(() => {
      updateActiveDot();
      checkVisibleReelPreviews();
      updateNavButtons();
    });
  }, { passive: true });

  updateNavButtons();
}

let reelObserver = null;
function initReelObserver() {
  if (!("IntersectionObserver" in window) || prefersReducedMotion) return;
  reelObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting && e.intersectionRatio >= 0.6) {
        playReelPreview(v);
      } else {
        pauseReelPreview(v);
      }
    });
    checkVisibleReelPreviews();
  }, {
    root: null,
    threshold: [0, 0.6]
  });

  document.querySelectorAll("video.reel-video").forEach((v) => reelObserver.observe(v));
}

checkVisibleReelPreviews = function() {
  if (prefersReducedMotion) return;
  const tracksToCheck = [
    { track: $("carousel-reels"), panel: $("panel-reels") },
    { track: $("reels-track"), panel: $("panel-hl-reels") }
  ];

  tracksToCheck.forEach(({ track, panel }) => {
    if (!track || !panel || panel.hidden) return;
    const cards = track.querySelectorAll(".reel-card");
    const trackRect = track.getBoundingClientRect();
    if (trackRect.width === 0) return;

    cards.forEach((c) => {
      if (activeReelPreviews.size >= MAX_CONCURRENT_REEL_PREVIEWS) return;
      const v = c.querySelector("video.reel-video");
      if (!v || activeReelPreviews.has(v)) return;
      const rect = c.getBoundingClientRect();
      const visibleLeft = Math.max(rect.left, trackRect.left);
      const visibleRight = Math.min(rect.right, trackRect.right);
      const visibleWidth = Math.max(0, visibleRight - visibleLeft);
      const ratio = visibleWidth / rect.width;
      if (ratio >= 0.6) {
        playReelPreview(v);
      }
    });
  });
};

function initOurHighlightsReels() {
  setupReelsCarousel({
    track: $("carousel-reels"),
    dotsContainer: $("client-reels-dots"),
    btnPrev: $("client-reels-btn-prev"),
    btnNext: $("client-reels-btn-next"),
    items: CLIENT_REELS,
    prefix: "client"
  });

  setupReelsCarousel({
    track: $("reels-track"),
    dotsContainer: $("reels-dots"),
    btnPrev: $("reels-btn-prev"),
    btnNext: $("reels-btn-next"),
    items: REELS,
    prefix: "reel"
  });

  initReelObserver();
}

if (lightboxClose) lightboxClose.onclick = closeLightbox;
if (lightboxBackdrop) lightboxBackdrop.onclick = closeLightbox;
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && lightbox && !lightbox.hidden) closeLightbox();
});

// 7. STICKY MOBILE BOTTOM BAR (below 1024px; hidden until hero ends and while #form is on screen)
(function initStickyBar() {
  const bar = $("sticky-bar");
  const heroEl = $("hero");
  const formEl = $("form");            // the bottom form section
  const stickyWa = $("sticky-wa-btn");
  const stickyCountdown = $("sticky-countdown");
  const stickyUrgencySep = $("sticky-urgency-sep");
  const stickySlots = $("sticky-slots");

  if (stickySlots) {
    stickySlots.textContent = `Only ${SLOTS_LEFT} ${SLOTS_LEFT === 1 ? "slot" : "slots"} left`;
  }

  if (stickyCountdown) {
    const STORAGE_KEY = "aarambh_sticky_countdown_end";
    const DURATION_MS = 5 * 60 * 1000;
    let endTime = 0;

    try {
      const saved = parseInt(sessionStorage.getItem(STORAGE_KEY) || "", 10);
      if (Number.isFinite(saved) && saved > 0) {
        endTime = saved;
      } else {
        endTime = Date.now() + DURATION_MS;
        sessionStorage.setItem(STORAGE_KEY, String(endTime));
      }
    } catch (err) {
      endTime = Date.now() + DURATION_MS;
    }

    let timerId = null;
    function renderCountdown() {
      const remainingSec = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
      if (remainingSec <= 0) {
        stickyCountdown.hidden = true;
        if (stickyUrgencySep) stickyUrgencySep.hidden = true;
        if (timerId) {
          clearInterval(timerId);
          timerId = null;
        }
        return;
      }
      const mins = String(Math.floor(remainingSec / 60)).padStart(2, "0");
      const secs = String(remainingSec % 60).padStart(2, "0");
      stickyCountdown.textContent = `${mins}:${secs}`;
    }

    renderCountdown();
    if (endTime > Date.now()) {
      timerId = setInterval(renderCountdown, 1000);
    }
  }

  if (stickyWa) {
    stickyWa.href = buildWhatsAppUrl();
    stickyWa.onclick = () => fireLeadPixel("WhatsApp_Sticky_Click");
  }
  if (!bar || !heroEl) return;

  let mainFormVisible = false;
  let ticking = false;

  function update() {
    ticking = false;
    let hide = true;

    if (window.innerWidth < 1024) {
      const barH = bar.offsetHeight || 130;
      // hero (including its contact form) has ended and is fully above the bar
      const heroEnded = heroEl.getBoundingClientRect().bottom <= window.innerHeight - barH;
      hide = !heroEnded || mainFormVisible;
    }

    bar.classList.toggle("hidden-sticky", hide);
    document.body.classList.toggle("sticky-on", !hide);
  }

  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });

  // hide the bar while the bottom form is on screen
  if ("IntersectionObserver" in window && formEl) {
    new IntersectionObserver((entries) => {
      mainFormVisible = entries[0].isIntersecting;
      update();
    }, { threshold: 0 }).observe(formEl);
  }

  update();
})();

// 9. SOCIAL CHANNELS CONFIGURATION (Our Highlights: Social Tab)
const SOCIALS = [
  {
    platform: "Instagram",
    handle: "@aarambhagency.in",
    url: "https://www.instagram.com/aarambhagency.in",
    followers: ""
  },
  {
    platform: "Facebook",
    handle: "Aarambh Agency",
    url: "https://www.facebook.com/aarambhagency",
    followers: ""
  },
  {
    platform: "LinkedIn",
    handle: "Aarambh Agency",
    url: "https://www.linkedin.com/in/aarambhagency",
    followers: ""
  },
  {
    platform: "X",
    handle: "@aarambhagency",
    url: "https://x.com/aarambhagency",
    followers: ""
  },
  {
    platform: "Threads",
    handle: "@aarambh.agency.in",
    url: "https://www.threads.com/@aarambh.agency.in",
    followers: ""
  }
];

const SOCIAL_ICONS = {
  Instagram: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>`,
  Facebook: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>`,
  LinkedIn: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>`,
  X: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path></svg>`,
  Threads: `<svg width="22" height="22" viewBox="0 0 192 192" fill="currentColor" aria-hidden="true"><path d="M141.537 88.9883C140.71 88.5919 139.87 88.2104 139.019 87.8451C137.537 60.5382 122.616 44.905 97.5619 44.745C97.4484 44.7443 97.3355 44.7443 97.222 44.745C75.2952 44.745 57.6974 58.7405 52.8878 79.4678L71.4938 83.7915C74.6291 70.2789 84.708 62.4632 97.2474 62.4632C97.3242 62.4632 97.401 62.4638 97.4772 62.4645C110.155 62.5459 118.98 71.7456 120.301 87.2758C113.237 86.8404 105.776 87.0544 98.0558 87.9407C72.8427 90.8354 58.0772 104.421 59.2942 123.633C60.4074 141.206 75.3116 151.728 92.5188 151.728C108.069 151.728 119.825 143.181 124.966 129.563C131.633 138.878 141.053 144.174 153.385 144.174C168.047 144.174 178.693 135.253 181.714 120.395L163.504 116.697C161.745 125.347 156.402 129.289 149.385 129.289C139.73 129.289 133.407 121.233 130.65 106.966C135.156 102.261 138.784 96.2238 141.537 88.9883ZM101.444 133.092C92.2046 133.092 84.8727 127.323 84.3471 119.027C83.7431 109.492 92.4283 103.551 103.541 102.275C108.974 101.651 114.28 101.597 119.266 102.046C117.29 122.95 109.914 133.092 101.444 133.092Z"/></svg>`
};

function initSocialHighlights() {
  const grid = $("social-cards-grid");
  if (!grid) return;
  grid.innerHTML = SOCIALS.map((item) => {
    const iconSvg = SOCIAL_ICONS[item.platform] || "";
    const followersHtml = item.followers ? `<span class="social-followers">${item.followers}</span>` : "";
    return `
      <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="social-card" aria-label="Aarambh Agency on ${item.platform} (opens in new tab)" role="listitem">
        <div class="social-icon-circle" aria-hidden="true">${iconSvg}</div>
        <div class="social-card-info">
          <span class="social-platform">${item.platform}</span>
          <span class="social-handle">${item.handle}</span>
          ${followersHtml}
        </div>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="social-arrow" aria-hidden="true">
          <line x1="7" y1="17" x2="17" y2="7"></line>
          <polyline points="7 7 17 7 17 17"></polyline>
        </svg>
      </a>
    `;
  }).join("");
}

function initClientSites() {
  const track = $("carousel-websites");
  const dotsContainer = $("client-sites-dots");
  if (!track) return;

  track.innerHTML = "";
  if (dotsContainer) dotsContainer.innerHTML = "";

  CLIENT_SITES.forEach((site, index) => {
    const num = String(index + 1).padStart(2, "0");
    const card = document.createElement("a");
    card.href = site.url;
    card.target = "_blank";
    card.rel = "noopener";
    card.className = "client-site-card";
    card.setAttribute("aria-label", `${site.name}, ${site.tag} website (opens in new tab)`);

    card.innerHTML = `
      <div class="site-card-top">
        <span class="site-card-tag">${site.tag}</span>
        <span class="site-card-num">${num}</span>
      </div>
      <div class="site-card-body">
        <h3 class="site-card-name">${site.name}</h3>
      </div>
      <div class="site-card-bottom">
        <span class="site-card-cta">
          View live site
          <svg class="site-card-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M7 17L17 7"/>
            <path d="M7 7h10v10"/>
          </svg>
        </span>
      </div>
    `;

    track.appendChild(card);

    if (dotsContainer) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = `reel-dot site-dot${index === 0 ? " active" : ""}`;
      dot.setAttribute("aria-label", `Go to site ${num}`);
      dot.addEventListener("click", () => {
        card.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
      });
      dotsContainer.appendChild(dot);
    }
  });

  if (dotsContainer) {
    let scrollRaf;
    track.addEventListener("scroll", () => {
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      scrollRaf = requestAnimationFrame(() => {
        const cards = [...track.querySelectorAll(".client-site-card")];
        const trackRect = track.getBoundingClientRect();
        const trackCenter = trackRect.left + trackRect.width / 2;
        let closestIndex = 0;
        let minDistance = Infinity;

        cards.forEach((card, idx) => {
          const rect = card.getBoundingClientRect();
          const cardCenter = rect.left + rect.width / 2;
          const dist = Math.abs(trackCenter - cardCenter);
          if (dist < minDistance) {
            minDistance = dist;
            closestIndex = idx;
          }
        });

        const dots = dotsContainer.querySelectorAll(".site-dot");
        dots.forEach((dot, idx) => {
          dot.classList.toggle("active", idx === closestIndex);
        });
      });
    }, { passive: true });
  }
}

function initClientSocials() {
  const container = $("carousel-social");
  if (!container) return;

  const instaIconSvg = `<svg class="client-social-insta-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>`;

  container.innerHTML = CLIENT_SOCIALS.map((item) => {
    const mediaHtml = item.avatar && item.avatar.trim() !== ""
      ? `<img src="${item.avatar}" alt="" loading="lazy" class="client-social-avatar" width="40" height="40">`
      : `<div class="client-social-icon-circle" aria-hidden="true">${instaIconSvg}</div>`;

    return `
      <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="client-social-capsule" aria-label="${item.name} on Instagram, @${item.handle} (opens in new tab)">
        ${mediaHtml}
        <span class="client-social-name">${item.name}</span>
        <span class="client-social-pill">Instagram</span>
      </a>
    `;
  }).join("");
}

function initGoogleBadge() {
  const slot = $("google-rating-slot");
  if (!slot) return;

  const ratingStr = String(GOOGLE_RATING || "").trim();
  const reviewsUrl = String(GOOGLE_REVIEWS_URL || "").trim();
  if (!ratingStr || !reviewsUrl || ratingStr.includes("[ENTER") || reviewsUrl.includes("[ENTER")) {
    slot.innerHTML = "";
    return;
  }

  const parsedRating = parseFloat(ratingStr);
  const fillPct = Number.isNaN(parsedRating) ? 100 : Math.max(0, Math.min(100, (parsedRating / 5) * 100));

  const badge = document.createElement("a");
  badge.className = "g-badge";
  badge.href = reviewsUrl;
  badge.target = "_blank";
  badge.rel = "noopener";
  badge.setAttribute("aria-label", `Rated ${ratingStr} out of 5 on Google, based on ${GOOGLE_REVIEW_COUNT} reviews`);
  badge.innerHTML = `
    <img src="assets/google-g.svg" alt="" width="22" height="22" onerror="this.style.display='none'">
    <span class="g-rating">${ratingStr}</span>
    <span class="g-stars" aria-hidden="true" style="--g-fill: ${fillPct}%;">
      <span class="g-stars-base">★★★★★</span>
      <span class="g-stars-fill">★★★★★</span>
    </span>
    <span class="g-count">${GOOGLE_REVIEW_COUNT} Google reviews</span>
  `;

  slot.innerHTML = "";
  slot.appendChild(badge);
}

// 10. SCROLL REVEAL & INIT ON READY
document.addEventListener("DOMContentLoaded", () => {
  initMetaPixel();
  initGoogleBadge();
  initOurHighlightsReels();
  initClientSites();
  initClientSocials();
  initSocialHighlights();

  const scrollToHeroForm = (e) => {
    const formTop = $("form-top");
    if (!formTop) return;
    e.preventDefault();
    formTop.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start"
    });
    const firstInput = formTop.querySelector('input[name="full_name"]');
    if (firstInput) {
      let focused = false;
      const doFocus = () => {
        if (focused) return;
        focused = true;
        firstInput.dataset.skipFocusScroll = "1";
        firstInput.focus({ preventScroll: true });
        setTimeout(() => { delete firstInput.dataset.skipFocusScroll; }, 400);
      };
      if (prefersReducedMotion) {
        doFocus();
      } else if ("onscrollend" in window) {
        window.addEventListener("scrollend", doFocus, { once: true });
        setTimeout(doFocus, 700);
      } else {
        setTimeout(doFocus, 500);
      }
    }
  };

  [$("header-cta-btn"), $("hero-cta-btn")].forEach((btn) => {
    if (btn) btn.addEventListener("click", scrollToHeroForm);
  });
  if ($("hero-trust")) $("hero-trust").textContent = TRUST_LINE_TEXT;
  if ($("hero-trust-strip") && !TRUST_LINE_TEXT) {
    $("hero-trust-strip").style.display = "none";
  }
  if ($("portfolio-link")) $("portfolio-link").href = PORTFOLIO_URL;

  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const revObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.style.opacity = "1";
          e.target.style.transform = "translateY(0)";
          revObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll(".problem-card, .how-step, .service-card, .case-study-card, .pricing-card").forEach((el) => {
      el.style.opacity = "0";
      el.style.transform = "translateY(16px)";
      el.style.transition = "opacity 0.4s ease, transform 0.4s ease";
      revObs.observe(el);
    });
  }
});