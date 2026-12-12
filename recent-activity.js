/* ==========================================================================
   AARAMBH: "Recent activity" pop-up (real data only)
   Shows anonymised, REAL recent call requests (business type + city + time),
   read from your Google Sheet through /api/recent.
   - Shows nothing if there are fewer than MIN_REAL_ITEMS real entries.
   - No names, no phone numbers.
   ========================================================================== */
(function () {
  "use strict";

  // ---- settings -----------------------------------------------------------
  var ENDPOINT       = "/api/recent";
  var MIN_REAL_ITEMS = 3;          // below this many real entries the pop-up stays hidden
  var MAX_AGE_DAYS   = 7;
  var START_DELAY    = 4000;       // wait after page load before the first card
  var SHOW_FOR       = 5000;       // how long a card stays visible
  var PAUSE_MIN      = 8000;       // random pause between cards (min)
  var PAUSE_MAX      = 14000;      // random pause between cards (max)
  var DISMISS_KEY    = "aarambh_recent_dismissed";

  // ---- owner tools (visitors never have these in the URL) ------------------------
  //   ?ra_preview=1  shows one clearly-labelled SAMPLE card so you can check the installation
  //   ?ra_debug=1    prints what the pop-up received, in the browser console (F12)
  var PARAMS = new URLSearchParams(location.search);
  var PREVIEW = PARAMS.get("ra_preview") === "1";
  var DEBUG   = PREVIEW || PARAMS.get("ra_debug") === "1";
  function dbg() { if (DEBUG && window.console) console.info.apply(console, ["[recent-activity]"].concat([].slice.call(arguments))); }

  // ---- guards -------------------------------------------------------------
  try { if (!PREVIEW && sessionStorage.getItem(DISMISS_KEY)) { dbg("dismissed earlier in this visit"); return; } } catch (e) {}

  var LABELS = {
    "jewellery": "jewellery business",
    "real estate": "real estate business",
    "clinic or healthcare": "clinic or healthcare business",
    "retail or showroom": "retail or showroom business",
    "education or coaching": "education or coaching business",
    "services": "service business",
    "other": "business"
  };

  function businessLabel(type) {
    var t = String(type || "").trim().toLowerCase();
    var label = LABELS[t] || (t ? t + " business" : "business");
    var article = /^[aeiou]/i.test(label) ? "An" : "A";
    return article + " " + label;
  }

  function timeAgo(ts) {
    var mins = Math.floor((Date.now() - ts) / 60000);
    if (mins < 2) return "A few minutes ago";
    if (mins < 60) return mins + " mins ago";
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs === 1 ? "1 hour ago" : hrs + " hours ago";
    var days = Math.floor(hrs / 24);
    return days === 1 ? "1 day ago" : days + " days ago";
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function randomPause() {
    return PAUSE_MIN + Math.random() * (PAUSE_MAX - PAUSE_MIN);
  }

  // ---- styles ---------------------------------------------------------------
  function injectStyles() {
    var css =
      ".ra-card{position:fixed;left:20px;bottom:20px;z-index:45;display:flex;align-items:center;gap:12px;" +
      "width:min(340px,calc(100vw - 24px));padding:12px 34px 12px 12px;background:#fff;color:#0B1F3A;" +
      "border:1px solid #E5E7EB;border-radius:14px;box-shadow:0 8px 28px rgba(11,31,58,.14);" +
      "font-family:inherit;opacity:0;transform:translateY(14px);pointer-events:none;" +
      "transition:opacity .45s ease,transform .45s ease}" +
      ".ra-card.ra-visible{opacity:1;transform:translateY(0);pointer-events:auto}" +
      ".ra-badge{position:relative;flex:0 0 auto;width:42px;height:42px;border-radius:50%;background:#E8EEF6;" +
      "color:#0B1F3A;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px}" +
      ".ra-dot{position:absolute;right:0;bottom:1px;width:11px;height:11px;border-radius:50%;background:#22C55E;" +
      "border:2px solid #fff}" +
      ".ra-text{min-width:0}" +
      ".ra-text p{margin:0;line-height:1.35}" +
      ".ra-l1{font-size:13.5px;font-weight:600}" +
      ".ra-l2{font-size:13px;color:#334155}" +
      ".ra-l3{font-size:11.5px;color:#64748B;margin-top:2px!important}" +
      ".ra-close{position:absolute;top:6px;right:8px;width:22px;height:22px;border:0;background:transparent;" +
      "color:#64748B;font-size:18px;line-height:1;cursor:pointer;border-radius:50%}" +
      ".ra-close:hover{background:#F1F5F9;color:#0B1F3A}" +
      "@media (prefers-reduced-motion:reduce){.ra-card{transform:none;transition:opacity .2s linear}}";
    var style = document.createElement("style");
    style.setAttribute("data-recent-activity", "");
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ---- card -------------------------------------------------------------------
  function buildCard() {
    var card = document.createElement("div");
    card.className = "ra-card";
    card.setAttribute("role", "status");
    card.setAttribute("aria-live", "polite");

    var badge = document.createElement("div"); badge.className = "ra-badge";
    var initial = document.createElement("span"); initial.className = "ra-initial";
    var dot = document.createElement("i"); dot.className = "ra-dot";
    badge.appendChild(initial); badge.appendChild(dot);

    var text = document.createElement("div"); text.className = "ra-text";
    var l1 = document.createElement("p"); l1.className = "ra-l1";
    var l2 = document.createElement("p"); l2.className = "ra-l2";
    var l3 = document.createElement("p"); l3.className = "ra-l3";
    text.appendChild(l1); text.appendChild(l2); text.appendChild(l3);

    var close = document.createElement("button");
    close.type = "button"; close.className = "ra-close";
    close.setAttribute("aria-label", "Dismiss"); close.textContent = "\u00D7";

    card.appendChild(badge); card.appendChild(text); card.appendChild(close);
    document.body.appendChild(card);
    return { card: card, initial: initial, l1: l1, l2: l2, l3: l3, close: close };
  }

  // keep the card clear of the mobile sticky bar (and its button)
  function placeCard(card) {
    var offset = 20;
    var bar = document.getElementById("sticky-bar");
    if (bar && !bar.classList.contains("hidden-sticky")) {
      var r = bar.getBoundingClientRect();
      if (r.height > 0 && r.top < window.innerHeight) offset = (window.innerHeight - r.top) + 12;
    }
    card.style.bottom = offset + "px";
    if (window.innerWidth < 1024) { card.style.left = "12px"; } else { card.style.left = "20px"; }
  }

  function formIsBusy() {
    var el = document.activeElement;
    return !!(el && el.closest && el.closest("form") &&
      /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  }

  // ---- main ---------------------------------------------------------------------
  function start(items) {
    injectStyles();
    var ui = buildCard();
    var queue = [];
    var lastShown = null;
    var stopped = false;
    var hideTimer = null, nextTimer = null, hideEndsAt = 0, hovering = false;

    function nextItem() {
      if (!queue.length) {
        queue = shuffle(items);
        if (lastShown && queue.length > 1 && queue[0] === lastShown) {   // never the same card twice in a row
          var swap = queue.pop(); queue.unshift(swap);
        }
      }
      var item = queue.shift();
      lastShown = item;
      return item;
    }

    function schedule(ms) {
      if (stopped) return;
      clearTimeout(nextTimer);
      nextTimer = setTimeout(show, ms);
    }

    function hide() {
      clearTimeout(hideTimer);
      ui.card.classList.remove("ra-visible");
      schedule(randomPause());
    }

    function armHide(ms) {
      clearTimeout(hideTimer);
      hideEndsAt = Date.now() + ms;
      hideTimer = setTimeout(hide, ms);
    }

    function show() {
      if (stopped) return;
      if (document.hidden || formIsBusy()) { schedule(randomPause()); return; }
      var item = nextItem();
      ui.initial.textContent = (item.city.charAt(0) || "A").toUpperCase();
      ui.l1.textContent = businessLabel(item.type) + " in " + item.city;
      ui.l2.textContent = "requested a free call";
      ui.l3.textContent = PREVIEW ? "Sample preview \u2022 not shown to visitors" : timeAgo(item.ts) + " \u2022 Recent activity";
      placeCard(ui.card);
      void ui.card.offsetWidth;                       // restart the transition cleanly
      ui.card.classList.add("ra-visible");
      armHide(SHOW_FOR);
    }

    ui.card.addEventListener("mouseenter", function () {
      hovering = true;
      if (ui.card.classList.contains("ra-visible")) clearTimeout(hideTimer);   // pause while hovering
    });
    ui.card.addEventListener("mouseleave", function () {
      hovering = false;
      if (ui.card.classList.contains("ra-visible")) armHide(2500);              // short grace, then continue
    });

    ui.close.addEventListener("click", function () {
      stopped = true;
      clearTimeout(hideTimer); clearTimeout(nextTimer);
      ui.card.classList.remove("ra-visible");
      try { sessionStorage.setItem(DISMISS_KEY, "1"); } catch (e) {}
    });

    schedule(START_DELAY);
  }

  function clean(raw) {
    var now = Date.now(), maxAge = MAX_AGE_DAYS * 86400000;
    return (Array.isArray(raw) ? raw : []).map(function (i) {
      return { type: String(i && i.type || "").slice(0, 60), city: String(i && i.city || "").trim().slice(0, 30), ts: Number(i && i.ts) || 0 };
    }).filter(function (i) {
      return i.city && i.ts && i.ts <= now + 300000 && (now - i.ts) <= maxAge;
    });
  }

  function init() {
    if (PREVIEW) {
      var n = Date.now();
      dbg("preview mode: showing sample cards (visitors will not see these)");
      start([{ type: "Real estate", city: "Surat", ts: n - 12 * 60000 },
             { type: "Jewellery", city: "Ahmedabad", ts: n - 3 * 3600000 },
             { type: "Retail or showroom", city: "Vadodara", ts: n - 25 * 60000 }]);
      return;
    }
    var done = false;
    var timer = setTimeout(function () { done = true; }, 6000);
    fetch(ENDPOINT, { headers: { "Accept": "application/json" } })
      .then(function (r) { dbg("/api/recent status:", r.status); return r.ok ? r.json() : { items: [] }; })
      .then(function (data) {
        clearTimeout(timer);
        if (done) { dbg("response took too long, giving up"); return; }
        var raw = (data && data.items) || [];
        var items = clean(raw);
        dbg("entries received:", raw.length, "| usable after checks:", items.length, "| needed:", MIN_REAL_ITEMS);
        if (items.length >= MIN_REAL_ITEMS) start(items);
        else dbg("not enough real entries, so no pop-up is shown");
      })
      .catch(function (err) { dbg("could not load /api/recent:", String(err)); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();