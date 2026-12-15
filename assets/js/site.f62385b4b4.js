/* Trinity Peaks Peptides — site interactions
   Zero scroll listeners, zero sticky-header JS toggling, zero above-the-fold
   flash, and zero card reveal animations for silky scrolling across Android
   WhatsApp WebViews, Samsung Internet, iOS Safari, and desktop browsers. */
(function () {
  "use strict";

  var reduceMotionMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var desktopMotionMQ = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* ---------- 21+ Research Verification Waiver Gate (<dialog>) ---------- */
  var AGE_KEY = "tp_age_ok";
  var ageGate = document.getElementById("ageGate");
  var ageForm = document.getElementById("ageGateForm");
  var ageCheck = document.getElementById("ageGateCheck");
  var ageEnter = document.getElementById("ageGateEnter");
  var ageExit = document.getElementById("ageGateExit");
  var ageMsg = document.getElementById("ageGateMsg");

  var isVerified = function () {
    try {
      window.localStorage.removeItem(AGE_KEY);
    } catch (e) {}
    try {
      var nav = window.performance && window.performance.getEntriesByType && window.performance.getEntriesByType("navigation")[0];
      var sameOrigin = document.referrer && document.referrer.indexOf(window.location.origin) === 0;
      var isReload = nav && nav.type === "reload";
      if (!sameOrigin && !isReload) {
        window.sessionStorage.removeItem(AGE_KEY);
        return false;
      }
      return window.sessionStorage.getItem(AGE_KEY) === "1";
    } catch (e) {
      return false;
    }
  };
  var markVerified = function () {
    try {
      window.sessionStorage.setItem(AGE_KEY, "1");
    } catch (e) {}
  };

  if (ageGate && typeof ageGate.showModal === "function") {
    if (!isVerified()) {
      ageGate.showModal();
    }
    /* Underlying page stays safely concealed behind opaque ::backdrop while modal is open */
    document.documentElement.classList.remove("gate-pending");

    var syncGateBtn = function () {
      if (!ageCheck || !ageEnter) return;
      var ok = ageCheck.checked;
      ageEnter.disabled = !ok;
      if (ok && ageMsg) {
        ageMsg.classList.remove("is-visible");
        ageCheck.removeAttribute("aria-describedby");
      }
    };

    if (ageCheck) {
      ageCheck.addEventListener("change", syncGateBtn);
      syncGateBtn();
    }

    if (ageForm) {
      ageForm.addEventListener("submit", function (e) {
        if (!ageCheck || !ageCheck.checked) {
          e.preventDefault();
          if (ageMsg) {
            ageMsg.classList.add("is-visible");
            ageCheck.setAttribute("aria-describedby", "ageGateMsg");
          }
          if (ageCheck) ageCheck.focus();
          return;
        }
        markVerified();
      });
    }

    /* Prevent Esc / mobile back gesture from bypassing the 21+ waiver even when closedby is unsupported */
    ageGate.addEventListener("cancel", function (e) {
      e.preventDefault();
      if (ageMsg && ageCheck) {
        ageMsg.classList.add("is-visible");
        ageCheck.setAttribute("aria-describedby", "ageGateMsg");
        ageCheck.focus();
      }
    });

    ageGate.addEventListener("close", function () {
      var val = ageGate.returnValue;
      ageGate.returnValue = "";
      if (val === "accept" && ageCheck && ageCheck.checked) {
        markVerified();
      } else if (!isVerified()) {
        ageGate.showModal();
      }
    });

    if (ageExit) {
      ageExit.addEventListener("click", function () {
        if (document.referrer && document.referrer.indexOf(window.location.origin) !== 0) {
          window.history.back();
        } else {
          window.location.href = "https://www.google.com/";
        }
      });
    }
  } else {
    document.documentElement.classList.remove("gate-pending");
  }

  /* Terms page one-tap verification button */
  var termsAcceptBtn = document.getElementById("termsAcceptBtn");
  if (termsAcceptBtn) {
    termsAcceptBtn.addEventListener("click", function () {
      markVerified();
      window.location.href = "/products";
    });
  }

  /* ---------- mobile menu ---------- */
  var toggle = document.getElementById("navToggle");
  var menu = document.getElementById("mobileMenu");
  var backdrop = document.getElementById("menuBackdrop");

  if (toggle && menu) {
    var setMenu = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      menu.hidden = !open;
      if (backdrop) backdrop.hidden = !open;
      document.body.classList.toggle("no-scroll", open);
    };

    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });

    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });

    if (backdrop) {
      backdrop.addEventListener("click", function () {
        setMenu(false);
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", function (e) {
      if (
        toggle.getAttribute("aria-expanded") === "true" &&
        !menu.contains(e.target) &&
        !toggle.contains(e.target)
      ) {
        setMenu(false);
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 980 && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
      }
    });
  }

  /* ---------- explicit same-page anchor scrolling ----------
     No global `scroll-behavior: smooth` in CSS because it fights touch
     momentum inside Android Custom Tabs and WebViews. Uses #pageScroll
     directly when html.inapp-wv scroll isolation is active. */
  var pageScroll = document.getElementById("pageScroll");
  var scrollToTarget = function (target, smooth) {
    if (!target) return;
    window.requestAnimationFrame(function () {
      if (document.documentElement.classList.contains("inapp-wv") && pageScroll) {
        var top =
          target.getBoundingClientRect().top -
          pageScroll.getBoundingClientRect().top +
          pageScroll.scrollTop -
          16;
        pageScroll.scrollTop = Math.max(0, Math.round(top));
      } else {
        target.scrollIntoView({
          behavior: smooth && !reduceMotionMQ.matches ? "smooth" : "auto",
          block: "start"
        });
      }
    });
  };

  document.addEventListener("click", function (e) {
    var link = e.target.closest('a[href*="#"]');
    if (!link) return;
    if (link.target === "_blank" || link.hasAttribute("download")) return;

    var url = new URL(link.href, window.location.href);
    var samePage =
      url.pathname === window.location.pathname &&
      url.origin === window.location.origin;
    if (!samePage || !url.hash || url.hash === "#") return;

    var target = document.getElementById(url.hash.slice(1));
    if (!target) return;

    e.preventDefault();
    scrollToTarget(target, true);
    history.replaceState(null, "", url.hash);
  });

  if (window.location.hash) {
    var jumpTarget = document.getElementById(window.location.hash.slice(1));
    if (jumpTarget) {
      window.setTimeout(function () {
        scrollToTarget(jumpTarget, false);
      }, 60);
    }
  }

  /* ---------- subtle below-the-fold fade (desktop fine-pointer only) ----------
     Touch devices & in-app mobile WebViews always render everything at full
     opacity with zero reveal hiding so fast flick-scrolling can never blink,
     stall, or pop. Above-the-fold elements are NEVER hidden or faded. */
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (
    reveals.length &&
    "IntersectionObserver" in window &&
    !reduceMotionMQ.matches &&
    desktopMotionMQ.matches
  ) {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var pending = [];

    reveals.forEach(function (el) {
      if (el.classList.contains("p-card")) return;
      var rect = el.getBoundingClientRect();
      if (rect.top > vh + 24) {
        el.classList.add("reveal--armed");
        pending.push(el);
      }
    });

    if (pending.length) {
      var show = function (el) {
        el.classList.remove("reveal--armed");
      };

      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            show(entry.target);
            observer.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px 80px 0px", threshold: 0.01 }
      );

      pending.forEach(function (el) {
        observer.observe(el);
      });

      /* Failsafe: guarantee nothing stays dimmed if user jumps quickly. */
      window.setTimeout(function () {
        pending.forEach(show);
        observer.disconnect();
      }, 2200);
    }
  }

  /* ---------- catalogue filtering ---------- */
  var grid = document.getElementById("productGrid");
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".p-card"));
    var chips = Array.prototype.slice.call(document.querySelectorAll(".chip"));
    var search = document.getElementById("productSearch");
    var results = document.getElementById("resultsCount");
    var empty = document.getElementById("emptyState");
    var clearBtn = document.getElementById("clearFilters");
    var filterWrap = document.getElementById("filterWrap");
    var filterBar = filterWrap ? filterWrap.querySelector(".filter-bar") : null;
    var activeFilter = "all";

    var lastWidth = window.innerWidth;
    var syncFilterFade = function () {
      if (!filterWrap || !filterBar) return;
      var maxScroll = filterBar.scrollWidth - filterBar.clientWidth;
      filterWrap.classList.toggle("is-scrolled-end", maxScroll <= 4 || filterBar.scrollLeft >= maxScroll - 6);
    };

    if (filterBar) {
      filterBar.addEventListener("scroll", syncFilterFade, { passive: true });
      /* Ignore vertical-only resizes caused by mobile browser toolbars collapsing */
      window.addEventListener("resize", function () {
        if (window.innerWidth === lastWidth) return;
        lastWidth = window.innerWidth;
        window.requestAnimationFrame(syncFilterFade);
      });
      window.requestAnimationFrame(syncFilterFade);
    }

    var apply = function () {
      var q = (search && search.value ? search.value : "").trim().toLowerCase();
      var shown = 0;

      cards.forEach(function (card) {
        var inCategory = activeFilter === "all" || card.dataset.category === activeFilter;
        var inSearch = !q || card.dataset.search.indexOf(q) !== -1;
        var show = inCategory && inSearch;
        card.hidden = !show;
        if (show) shown++;
      });

      if (results) {
        results.textContent = shown + (shown === 1 ? " product" : " products");
      }
      if (empty) empty.hidden = shown !== 0;
      grid.hidden = shown === 0;
    };

    var setFilter = function (value) {
      activeFilter = value;
      chips.forEach(function (chip) {
        var isActive = chip.dataset.filter === value;
        chip.classList.toggle("is-active", isActive);
        chip.setAttribute("aria-pressed", String(isActive));
      });
    };

    var syncUrl = function (value) {
      var url = new URL(window.location.href);
      if (value === "all") url.searchParams.delete("category");
      else url.searchParams.set("category", value);
      window.history.replaceState({}, "", url.pathname + url.search);
    };

    chips.forEach(function (chip) {
      chip.setAttribute("aria-pressed", String(chip.classList.contains("is-active")));
      chip.addEventListener("click", function () {
        setFilter(chip.dataset.filter);
        apply();
        syncUrl(chip.dataset.filter);
      });
    });

    if (search) search.addEventListener("input", apply);

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (search) search.value = "";
        setFilter("all");
        apply();
        syncUrl("all");
        if (search) search.focus();
      });
    }

    var params = new URLSearchParams(window.location.search);
    var initial = params.get("category");
    if (initial && chips.some(function (c) { return c.dataset.filter === initial; })) {
      setFilter(initial);
    }
    apply();
  }

  /* ---------- accordion: one open at a time ---------- */
  var accs = Array.prototype.slice.call(document.querySelectorAll(".acc"));
  accs.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      accs.forEach(function (other) {
        if (other !== item && other.open) other.open = false;
      });
    });
  });
})();
