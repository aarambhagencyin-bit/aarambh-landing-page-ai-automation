/* ==========================================================================
   Recent Bookings Notification Pill
   Loads all 36 records from src/data/appointments.json and displays
   "{Name} just booked an appointment from {City}" in a top-center white pill.
   ========================================================================== */
(function (global) {
  "use strict";

  var DEFAULTS = {
    dataUrl: "src/data/appointments.json",
    initialDelayMs: 4000,
    visibleDurationMs: 5000,
    hiddenMinMs: 8000,
    hiddenMaxMs: 14000,
    exitDurationMs: 320,
    dismissStorageKey: "aarambh_recent_bookings_dismissed"
  };

  function shuffleRecords(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function randomHiddenDelay(minMs, maxMs) {
    return Math.round(minMs + Math.random() * (maxMs - minMs));
  }

  function normalizeRecords(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
      .map(function (item) {
        return {
          Name: String((item && item.Name) || "").trim(),
          City: String((item && item.City) || "").trim(),
          State_or_UT: String((item && item.State_or_UT) || "").trim(),
          Activity: String((item && item.Activity) || "").trim(),
          Time_Ago: String((item && item.Time_Ago) || "").trim()
        };
      })
      .filter(function (item) {
        return Boolean(item.Name && item.City);
      });
  }

  function buildBannerElement() {
    var banner = document.createElement("aside");
    banner.className = "rb-banner";
    banner.setAttribute("role", "status");
    banner.setAttribute("aria-live", "polite");
    banner.setAttribute("aria-label", "Recent booking notification");

    var text = document.createElement("p");
    text.className = "rb-text";

    var nameEl = document.createElement("span");
    nameEl.className = "rb-name";

    var middleEl = document.createElement("span");
    middleEl.className = "rb-middle";
    middleEl.textContent = " just booked an appointment from ";

    var cityEl = document.createElement("span");
    cityEl.className = "rb-city";

    var timeWrapEl = document.createElement("span");
    timeWrapEl.className = "rb-time-wrap";

    var timeSepEl = document.createElement("span");
    timeSepEl.className = "rb-time-sep";
    timeSepEl.setAttribute("aria-hidden", "true");
    timeSepEl.textContent = "\u00B7 ";

    var timeEl = document.createElement("span");
    timeEl.className = "rb-time";

    timeWrapEl.appendChild(timeSepEl);
    timeWrapEl.appendChild(timeEl);

    text.appendChild(nameEl);
    text.appendChild(middleEl);
    text.appendChild(cityEl);
    text.appendChild(document.createTextNode(" "));
    text.appendChild(timeWrapEl);

    banner.appendChild(text);

    return {
      banner: banner,
      nameEl: nameEl,
      cityEl: cityEl,
      timeWrapEl: timeWrapEl,
      timeEl: timeEl
    };
  }

  function createRecentBookingsNotification(userOptions) {
    var opts = Object.assign({}, DEFAULTS, userOptions || {});

    var records = [];
    var queue = [];
    var lastShown = null;
    var ui = null;

    var destroyed = false;
    var hovering = false;
    var activeTimer = null;
    var exitTimer = null;
    var phase = "idle"; // "initial" | "visible" | "hidden" | "idle"
    var phaseEndsAt = 0;
    var pausedRemainingMs = 0;

    function clearTimers() {
      if (activeTimer !== null) {
        clearTimeout(activeTimer);
        activeTimer = null;
      }
      if (exitTimer !== null) {
        clearTimeout(exitTimer);
        exitTimer = null;
      }
    }

    function nextRecord() {
      if (queue.length === 0) {
        queue = shuffleRecords(records);
        if (lastShown && queue.length > 1 && queue[0].Name === lastShown.Name) {
          var swap = queue.shift();
          queue.push(swap);
        }
      }
      var item = queue.shift();
      lastShown = item;
      return item;
    }

    function schedulePhase(nextPhase, delayMs, fn) {
      if (destroyed) return;
      if (activeTimer !== null) {
        clearTimeout(activeTimer);
        activeTimer = null;
      }
      phase = nextPhase;
      pausedRemainingMs = Math.max(0, delayMs);
      if (document.hidden || (nextPhase === "visible" && hovering)) {
        return;
      }
      phaseEndsAt = Date.now() + pausedRemainingMs;
      activeTimer = setTimeout(function () {
        activeTimer = null;
        pausedRemainingMs = 0;
        fn();
      }, pausedRemainingMs);
    }

    function showNext() {
      if (destroyed || !ui || records.length === 0) return;
      if (document.hidden) {
        phase = "initial";
        pausedRemainingMs = 0;
        return;
      }

      var item = nextRecord();
      ui.nameEl.textContent = item.Name;
      ui.cityEl.textContent = item.City;
      if (item.Time_Ago) {
        ui.timeEl.textContent = item.Time_Ago;
        ui.timeWrapEl.hidden = false;
      } else {
        ui.timeEl.textContent = "";
        ui.timeWrapEl.hidden = true;
      }

      if (exitTimer !== null) {
        clearTimeout(exitTimer);
        exitTimer = null;
      }
      ui.banner.classList.remove("rb-exiting");
      ui.banner.classList.remove("rb-visible");
      void ui.banner.offsetWidth;
      ui.banner.classList.add("rb-visible");

      schedulePhase("visible", opts.visibleDurationMs, hideCurrent);
    }

    function hideCurrent() {
      if (destroyed || !ui) return;
      ui.banner.classList.remove("rb-visible");
      ui.banner.classList.add("rb-exiting");

      if (exitTimer !== null) clearTimeout(exitTimer);
      exitTimer = setTimeout(function () {
        exitTimer = null;
        if (ui) ui.banner.classList.remove("rb-exiting");
      }, opts.exitDurationMs);

      var waitMs = randomHiddenDelay(opts.hiddenMinMs, opts.hiddenMaxMs);
      schedulePhase("hidden", waitMs, showNext);
    }

    function onMouseEnter() {
      hovering = true;
      if (phase === "visible" && activeTimer !== null) {
        clearTimeout(activeTimer);
        activeTimer = null;
        pausedRemainingMs = Math.max(0, phaseEndsAt - Date.now());
      }
    }

    function onMouseLeave() {
      hovering = false;
      if (destroyed || document.hidden) return;
      if (phase === "visible" && activeTimer === null) {
        var remaining = pausedRemainingMs > 0 ? pausedRemainingMs : 250;
        schedulePhase("visible", remaining, hideCurrent);
      }
    }

    function onVisibilityChange() {
      if (destroyed) return;
      if (document.hidden) {
        if (activeTimer !== null) {
          clearTimeout(activeTimer);
          activeTimer = null;
          pausedRemainingMs = Math.max(0, phaseEndsAt - Date.now());
        }
        return;
      }

      if (phase === "initial") {
        if (pausedRemainingMs > 0) {
          schedulePhase("initial", pausedRemainingMs, showNext);
        } else {
          showNext();
        }
      } else if (phase === "visible" && !hovering) {
        var visRemaining = pausedRemainingMs > 0 ? pausedRemainingMs : opts.visibleDurationMs;
        schedulePhase("visible", visRemaining, hideCurrent);
      } else if (phase === "hidden") {
        var hidRemaining = pausedRemainingMs > 0
          ? pausedRemainingMs
          : randomHiddenDelay(opts.hiddenMinMs, opts.hiddenMaxMs);
        schedulePhase("hidden", hidRemaining, showNext);
      }
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      clearTimers();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
      if (ui) {
        ui.banner.removeEventListener("mouseenter", onMouseEnter);
        ui.banner.removeEventListener("mouseleave", onMouseLeave);
        if (ui.banner.parentNode) {
          ui.banner.parentNode.removeChild(ui.banner);
        }
      }
    }

    function onPageHide() {
      destroy();
    }

    function mountAndStart(loadedRecords) {
      if (destroyed || loadedRecords.length === 0) return;
      records = loadedRecords;
      ui = buildBannerElement();
      document.body.appendChild(ui.banner);

      ui.banner.addEventListener("mouseenter", onMouseEnter);
      ui.banner.addEventListener("mouseleave", onMouseLeave);
      document.addEventListener("visibilitychange", onVisibilityChange);
      window.addEventListener("pagehide", onPageHide);

      schedulePhase("initial", opts.initialDelayMs, showNext);
    }

    fetch(opts.dataUrl, { headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("Failed to load appointments.json: " + res.status);
        return res.json();
      })
      .then(function (data) {
        mountAndStart(normalizeRecords(data));
      })
      .catch(function () {});

    return {
      destroy: function () {
        destroy();
      }
    };
  }

  global.RecentBookingsNotification = {
    create: createRecentBookingsNotification
  };

  function autoStart() {
    createRecentBookingsNotification();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoStart, { once: true });
  } else {
    autoStart();
  }
})(window);
