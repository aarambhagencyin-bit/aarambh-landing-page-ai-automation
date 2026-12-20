// Aarambh Agency — AI Automation Landing Page Vanilla JS

// 1. CONFIGURATION PLACEHOLDERS
const WHATSAPP_NUMBER = "917016160667";
const FORM_ENDPOINT = "/api/lead";
const META_PIXEL_ID = "1740121744339013";
const TRUST_LINE_TEXT = "";

const GOOGLE_RATING = "4.5";
const GOOGLE_REVIEW_COUNT = "80+";
const GOOGLE_REVIEWS_URL = "https://g.page/r/CXaL0WOpWoEKEBM";

const $ = (id) => document.getElementById(id);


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

// 4. MULTI-STEP FORM ENGINE (7 Steps)
let isSubmittingLead = false;
let sessionLeadIdFallback = "";
let lastPartialSentFallback = "";
let leadEventIdFallback = "";

// One Meta event_id per lead. It is created when name + number are saved (step 2) and reused when the form is
// finished, so Meta counts the same person once even though the server event is sent first.
function getLeadEventId() {
  try {
    const existing = sessionStorage.getItem("aarambh_partial_event_id");
    if (existing) return existing;
    const created = "lead_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem("aarambh_partial_event_id", created);
    return created;
  } catch (err) {
    if (!leadEventIdFallback) {
      leadEventIdFallback = "lead_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
    }
    return leadEventIdFallback;
  }
}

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
  const TOTAL = 8;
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
  const btnPhone = root.querySelector('[data-next="3"]');
  const btnNext2 = root.querySelector('[data-next="4"]');
  const btnNext4 = root.querySelector('[data-next="6"]');
  const btnNext6 = root.querySelector('[data-next="8"]');
  if (!form) return;

  const hp = root.querySelector('input[name="company_fax_hp"]');
  const nameInp = root.querySelector('input[name="full_name"]');
  const bizOtherWrap = root.querySelector('[id$="-business_other_wrap"]');
  const bizOtherInp = root.querySelector('input[name="business_other"]');
  const bizNameCityInp = root.querySelector('input[name="business_name_city"]');
  const probOtherWrap = root.querySelector('[id$="-problem_other_wrap"]');
  const probOtherInp = root.querySelector('input[name="problem_other"]');
  const phoneInp = root.querySelector('input[name="whatsapp_number"]');
  const emailInp = root.querySelector('input[name="email"]');
  const webInp = root.querySelector('input[name="website_or_instagram"]');

  const errName = root.querySelector('[data-error="full_name"]');
  const errBizType = root.querySelector('[data-error="business_type"]');
  const errBizOther = root.querySelector('[data-error="business_other"]');
  const errBizNameCity = root.querySelector('[data-error="business_name_city"]');
  const errCurrentProcess = root.querySelector('[data-error="current_process"]');
  const errMainProblem = root.querySelector('[data-error="main_problem"]');
  const errProbOther = root.querySelector('[data-error="problem_other"]');
  const errAdBudget = root.querySelector('[data-error="ad_budget"]');
  const errStartTiming = root.querySelector('[data-error="start_timing"]');
  const errDecisionMaker = root.querySelector('[data-error="decision_maker"]');
  const errPhone = root.querySelector('[data-error="whatsapp_number"]');
  const errEmail = root.querySelector('[data-error="email"]');
  const namePlaceholders = root.querySelectorAll(".js-lead-name");

  function toggleBusinessOther(show) {
    if (!bizOtherWrap) return;
    bizOtherWrap.hidden = !show;
    bizOtherWrap.style.display = show ? "flex" : "none";
    if (!show) {
      if (bizOtherInp) bizOtherInp.value = "";
      delete answers.business_other;
      if (errBizOther) errBizOther.textContent = "";
    }
  }

  function toggleProblemOther(show) {
    if (!probOtherWrap) return;
    probOtherWrap.hidden = !show;
    probOtherWrap.style.display = show ? "flex" : "none";
    if (!show) {
      if (probOtherInp) probOtherInp.value = "";
      delete answers.problem_other;
      if (errProbOther) errProbOther.textContent = "";
    }
  }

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
      if (errName) errName.textContent = "Please enter your first name.";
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

  function validateBusinessOther(shouldFocus = true) {
    if (answers.business_type !== "Other") {
      delete answers.business_other;
      if (errBizOther) errBizOther.textContent = "";
      return true;
    }
    const val = bizOtherInp ? bizOtherInp.value.trim() : "";
    if (!val || val.length < 2) {
      if (errBizOther) errBizOther.textContent = "Please tell us about your business.";
      if (shouldFocus && bizOtherInp) bizOtherInp.focus();
      return false;
    }
    answers.business_other = val;
    if (errBizOther) errBizOther.textContent = "";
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

  function validateProblemOther(shouldFocus = true) {
    if (answers.main_problem !== "Something else") {
      delete answers.problem_other;
      if (errProbOther) errProbOther.textContent = "";
      return true;
    }
    const val = probOtherInp ? probOtherInp.value.trim() : "";
    if (!val || val.length < 2) {
      if (errProbOther) errProbOther.textContent = "Please tell us what you need.";
      if (shouldFocus && probOtherInp) probOtherInp.focus();
      return false;
    }
    answers.problem_other = val;
    if (errProbOther) errProbOther.textContent = "";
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
    const nameVal = (answers.full_name || "").trim();
    if (!nameVal) return;

    const phoneDigits = (answers.whatsapp_number || "").trim();
    const formattedPhone = phoneDigits ? "+91" + phoneDigits : "";

    const dedupeKey = JSON.stringify({
      full_name: nameVal,
      business_type: answers.business_type || "",
      whatsapp_number: phoneDigits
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
      event_id: getLeadEventId(),
      full_name: nameVal,
      whatsapp_number: formattedPhone,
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

  if (btnPhone) {
    btnPhone.onclick = () => {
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

  if (btnNext2) {
    btnNext2.onclick = () => {
      if (!validateName(false)) {
        current = 1;
        updateUI();
        return;
      }
      if (!validatePhone(false)) {
        current = 2;
        updateUI();
        return;
      }
      const bizTypeOk = validateBusinessType();
      const bizOtherOk = validateBusinessOther(bizTypeOk);
      const bizNameOk = validateBusinessNameCity(bizTypeOk && bizOtherOk);
      if (bizTypeOk && bizOtherOk && bizNameOk) {
        current = 4;
        updateUI();
      }
    };
  }

  if (btnNext4) {
    btnNext4.onclick = () => {
      if (autoAdvanceTimer) {
        clearTimeout(autoAdvanceTimer);
        autoAdvanceTimer = null;
      }
      const hasProblem = Boolean(answers.main_problem);
      if (!hasProblem && errMainProblem) {
        errMainProblem.textContent = "Please select what would make the biggest difference.";
      }
      const probOtherOk = validateProblemOther(hasProblem);
      if (hasProblem && probOtherOk) {
        current = 6;
        updateUI();
      }
    };
  }

  if (btnNext6) {
    btnNext6.onclick = () => {
      const hasTiming = Boolean(answers.start_timing);
      const hasDecision = Boolean(answers.decision_maker);
      if (!hasTiming && errStartTiming) {
        errStartTiming.textContent = "Please select when you want to start.";
      }
      if (!hasDecision && errDecisionMaker) {
        errDecisionMaker.textContent = "Please select an option.";
      }
      if (hasTiming && hasDecision) {
        current = 8;
        updateUI();
        if (emailInp) emailInp.focus();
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

  if (bizOtherInp) {
    bizOtherInp.oninput = () => { if (errBizOther) errBizOther.textContent = ""; };
    bizOtherInp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (bizNameCityInp && !bizNameCityInp.value.trim()) {
          bizNameCityInp.focus();
        } else if (btnNext2) {
          btnNext2.click();
        }
      }
    });
  }

  if (bizNameCityInp) {
    bizNameCityInp.oninput = () => { if (errBizNameCity) errBizNameCity.textContent = ""; };
    bizNameCityInp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (btnNext2) btnNext2.click();
      }
    });
  }

  if (probOtherInp) {
    probOtherInp.oninput = () => { if (errProbOther) errProbOther.textContent = ""; };
    probOtherInp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (btnNext4) btnNext4.click();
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
        if (btnPhone) btnPhone.click();
      }
    });
  }

  if (emailInp) {
    emailInp.oninput = () => { if (errEmail) errEmail.textContent = ""; };
  }

  [nameInp, bizOtherInp, bizNameCityInp, probOtherInp, phoneInp, emailInp, webInp].forEach((inp) => {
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

      if (name === "business_type") {
        const isOther = val === "Other";
        toggleBusinessOther(isOther);
        if (isOther && bizOtherInp) bizOtherInp.focus();
      }

      if (name === "main_problem") {
        const isOther = val === "Something else";
        toggleProblemOther(isOther);
        if (isOther && probOtherInp) probOtherInp.focus();
      }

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
    const bizOtherOk = validateBusinessOther(false);
    const bizNameOk = validateBusinessNameCity(false);
    if (!bizTypeOk || !bizOtherOk || !bizNameOk) {
      current = 3;
      updateUI();
      if (bizTypeOk && !bizOtherOk && bizOtherInp) bizOtherInp.focus();
      else if (bizTypeOk && bizOtherOk && !bizNameOk && bizNameCityInp) bizNameCityInp.focus();
      return;
    }

    if (!answers.current_process) {
      if (errCurrentProcess) errCurrentProcess.textContent = "Please select how you handle new enquiries.";
      current = 4;
      updateUI();
      return;
    }

    const hasProblem = Boolean(answers.main_problem);
    const probOtherOk = validateProblemOther(false);
    if (!hasProblem || !probOtherOk) {
      if (!hasProblem && errMainProblem) {
        errMainProblem.textContent = "Please select what would make the biggest difference.";
      }
      current = 5;
      updateUI();
      if (hasProblem && !probOtherOk && probOtherInp) probOtherInp.focus();
      return;
    }

    if (!answers.ad_budget) {
      if (errAdBudget) errAdBudget.textContent = "Please select your budget.";
      current = 6;
      updateUI();
      return;
    }

    if (!answers.start_timing || !answers.decision_maker) {
      if (!answers.start_timing && errStartTiming) {
        errStartTiming.textContent = "Please select when you want to start.";
      }
      if (!answers.decision_maker && errDecisionMaker) {
        errDecisionMaker.textContent = "Please select an option.";
      }
      current = 7;
      updateUI();
      return;
    }

    if (!validateEmail(false)) {
      current = 8;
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

    const leadPriority = (answers.ad_budget && !/^under/i.test(answers.ad_budget)) ? "high" : "low";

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
    if (payload.business_type !== "Other" || !payload.business_other) {
      delete payload.business_other;
    }
    if (payload.main_problem !== "Something else" || !payload.problem_other) {
      delete payload.problem_other;
    }
    payload.whatsapp_number = "+91" + payload.whatsapp_number;

    // Same event_id goes to the server (CAPI via Apps Script) and to the Pixel on thank-you.html,
    // so Meta counts one lead instead of two.
    const eventId = getLeadEventId();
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
          ["Business details", answers.business_type === "Other" ? answers.business_other : ""],
          ["Business name & city", answers.business_name_city],
          ["Current enquiry process", answers.current_process],
          ["Biggest problem", answers.main_problem],
          ["Other problem details", answers.main_problem === "Something else" ? answers.problem_other : ""],
          ["Setup budget", answers.ad_budget],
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
        sessionStorage.removeItem("aarambh_lead_id");
        sessionStorage.removeItem("aarambh_partial_event_id");
        sessionStorage.removeItem("aarambh_partial_sent");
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
    window.location.href = `thank-you.html?niche=${encodeURIComponent((answers.business_type === "Other" ? answers.business_other : answers.business_type) || "business")}`;
  };

  updateUI();
}

document.querySelectorAll(".lead-form").forEach(initLeadForm);

document.querySelectorAll(".form-wa-direct-btn").forEach((btn) => {
  const loc = btn.getAttribute("data-form-location") || (btn.id.startsWith("top-") ? "top" : "main");
  btn.href = buildWhatsAppUrl();
  btn.onclick = () => fireLeadPixel("WhatsApp_FormDirect_Click", { form_location: loc });
});

// 7. STICKY MOBILE BOTTOM BAR (below 1024px; hidden until hero ends and while #form is on screen)
(function initStickyBar() {
  const SLOTS_LEFT = 2;
  const bar = $("sticky-bar");
  const heroEl = $("hero");
  const formEl = $("form");            // the bottom form section
  const stickyCountdown = $("sticky-countdown");
  const stickyUrgencySep = $("sticky-urgency-sep");
  const stickySlots = $("sticky-slots");

  if (stickySlots) {
    stickySlots.textContent = `Only ${SLOTS_LEFT} ${SLOTS_LEFT === 1 ? "slot" : "slots"} left`;
  }

  if (stickyCountdown) {
    const STORAGE_KEY = "aarambh_sticky_5m_end";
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

// 9. AI CHATBOT SHOWCASE TABS
function initChatbotShowcase() {
  const section = $("chatbot-showcase");
  if (!section) return;

  const tabs = Array.from(section.querySelectorAll(".showcase-tab"));
  const panels = Array.from(section.querySelectorAll(".showcase-panel"));
  const captionEl = $("showcase-caption");
  const replayBtn = $("showcase-replay-btn");
  if (!tabs.length || !panels.length) return;

  const CAPTIONS = {
    clinic: "Clinic · Treatment pricing, slot booking, reminders & Google reviews",
    "real-estate": "Real Estate · Flat matching, brochure delivery, site visits & reminders",
    ecommerce: "E-commerce · Product recommendations, COD answers, payment links & reviews"
  };

  let activeDemo = "clinic";
  let sectionInView = true;

  function postToPanel(panel, payload) {
    if (!panel) return;
    const frame = panel.querySelector("iframe");
    if (!frame || !frame.contentWindow) return;
    try {
      frame.contentWindow.postMessage(payload, "*");
    } catch (err) {}
  }

  function syncPanels() {
    panels.forEach((panel) => {
      const isMatch = panel.getAttribute("data-demo") === activeDemo;
      panel.hidden = !isMatch;
      panel.classList.toggle("is-active", isMatch);
      postToPanel(panel, { type: "showcase-visibility", active: isMatch && sectionInView });
    });
  }

  function selectTab(demoId, shouldFocus) {
    if (!demoId || demoId === activeDemo) {
      if (shouldFocus) {
        const currentTab = tabs.find((t) => t.getAttribute("data-demo") === activeDemo);
        if (currentTab) currentTab.focus();
      }
      return;
    }

    activeDemo = demoId;

    tabs.forEach((tab) => {
      const isMatch = tab.getAttribute("data-demo") === activeDemo;
      tab.classList.toggle("active", isMatch);
      tab.setAttribute("aria-selected", isMatch ? "true" : "false");
      tab.setAttribute("tabindex", isMatch ? "0" : "-1");
      if (isMatch && shouldFocus) tab.focus();
    });

    if (captionEl && CAPTIONS[activeDemo]) {
      captionEl.textContent = CAPTIONS[activeDemo];
    }

    syncPanels();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      selectTab(tab.getAttribute("data-demo"), false);
    });

    tab.addEventListener("keydown", (e) => {
      let nextIndex = null;
      if (e.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (e.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") nextIndex = 0;
      else if (e.key === "End") nextIndex = tabs.length - 1;

      if (nextIndex !== null) {
        e.preventDefault();
        selectTab(tabs[nextIndex].getAttribute("data-demo"), true);
      }
    });
  });

  panels.forEach((panel) => {
    const frame = panel.querySelector("iframe");
    if (frame) {
      frame.addEventListener("load", () => {
        const isMatch = panel.getAttribute("data-demo") === activeDemo;
        postToPanel(panel, { type: "showcase-visibility", active: isMatch && sectionInView });
      });
    }
  });

  if (replayBtn) {
    replayBtn.addEventListener("click", () => {
      const activePanel = panels.find((p) => p.getAttribute("data-demo") === activeDemo);
      postToPanel(activePanel, { type: "showcase-replay" });
    });
  }

  if ("IntersectionObserver" in window) {
    sectionInView = false;
    new IntersectionObserver((entries) => {
      sectionInView = entries[0].isIntersecting;
      syncPanels();
    }, { threshold: 0.15 }).observe(section);
  }
}

// 10. INIT ON READY
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.addEventListener("DOMContentLoaded", () => {
  initGoogleBadge();
  initChatbotShowcase();

  const scrollToHeroForm = (e) => {
    const formTop = $("form-top");
    if (!formTop) return;
    e.preventDefault();
    formTop.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    const firstInput = formTop.querySelector('.form-step.active input:not([type="hidden"])') || formTop.querySelector('input[name="full_name"]');
    if (firstInput) {
      let focused = false;
      const doFocus = () => {
        if (focused) return;
        focused = true;
        firstInput.dataset.skipFocusScroll = "1";
        firstInput.focus({ preventScroll: true });
        setTimeout(() => { delete firstInput.dataset.skipFocusScroll; }, 400);
      };
      if (prefersReducedMotion) doFocus();
      else if ("onscrollend" in window) {
        window.addEventListener("scrollend", doFocus, { once: true });
        setTimeout(doFocus, 700);
      } else setTimeout(doFocus, 500);
    }
  };

  document.querySelectorAll('a[href="#form-top"]').forEach((btn) => {
    btn.addEventListener("click", scrollToHeroForm);
  });
  if ($("hero-trust")) $("hero-trust").textContent = TRUST_LINE_TEXT;
  if ($("hero-trust-strip") && !TRUST_LINE_TEXT) $("hero-trust-strip").style.display = "none";

  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const revObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.style.opacity = "1";
          e.target.style.transform = "translateY(0)";
          revObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll(".problem-card, .how-step, .service-card, .pricing-card").forEach((el) => {
      el.style.opacity = "0";
      el.style.transform = "translateY(16px)";
      el.style.transition = "opacity 0.4s ease, transform 0.4s ease";
      revObs.observe(el);
    });
  }
});
