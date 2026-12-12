/* KeClinic on WordPress: the site's interactive parts without React (header menus, reveal on scroll,
   product tour, calculator, pricing toggles, contact form, sticky CTA, number tickers). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rtl = document.documentElement.dir === "rtl";
  var lang = /^(ar|ru|de)$/.test(document.documentElement.lang) ? document.documentElement.lang : "en";
  var intlTag = { ar: "ar-EG", ru: "ru-RU", de: "de-DE", en: "en-US" }[lang];
  var nf = function (opts) { return new Intl.NumberFormat(intlTag, opts); };

  /* ---------- Header ---------- */
  var header = $("header");
  if (header) {
    var bar = $("[data-kc-bar]", header);
    var solidCls = ["border-black/5", "bg-white/90", "shadow-lg", "shadow-black/5", "backdrop-blur-xl"];
    // Every page opens on the dark hero (as Shell's dark default on the Next.js site).
    var dark = !document.body.classList.contains("kc-light");
    if (dark) header.setAttribute("data-kc-dark", "");
    var openMenu = null, mobileOpen = false, timer = null;
    var setSolid = function () {
      var solid = window.scrollY > 12 || openMenu !== null || mobileOpen;
      header.classList.toggle("kc-solid", solid);
      solidCls.forEach(function (c) { bar.classList.toggle(c, solid); });
      bar.classList.toggle("border-transparent", !solid);
    };
    var show = function (k) {
      clearTimeout(timer);
      openMenu = k;
      $$("[data-kc-panel]", header).forEach(function (p) { p.hidden = p.getAttribute("data-kc-panel") !== k; });
      $$("[data-kc-trigger]", header).forEach(function (t) { t.setAttribute("aria-expanded", String(t.getAttribute("data-kc-trigger") === k)); });
      setSolid();
    };
    var hide = function () { show(null); openMenu = null; setSolid(); };
    $$("[data-kc-hover]", header).forEach(function (el) {
      el.addEventListener("mouseenter", function () { var k = el.getAttribute("data-kc-hover"); k ? show(k) : hide(); });
    });
    $$("[data-kc-panel]", header).forEach(function (p) { p.addEventListener("mouseenter", function () { clearTimeout(timer); }); });
    bar.addEventListener("mouseleave", function () { timer = setTimeout(hide, 120); });
    $$("[data-kc-trigger]", header).forEach(function (t) {
      t.addEventListener("click", function () { var k = t.getAttribute("data-kc-trigger"); openMenu === k ? hide() : show(k); });
      t.addEventListener("focus", function () { show(t.getAttribute("data-kc-trigger")); });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
    document.addEventListener("click", function (e) { if (openMenu && !header.contains(e.target)) hide(); });

    var burger = $("[data-kc-burger]", header), mobile = $("[data-kc-mobile]", header);
    if (burger && mobile) {
      burger.addEventListener("click", function () {
        mobileOpen = !mobileOpen;
        mobile.hidden = !mobileOpen;
        burger.setAttribute("aria-expanded", String(mobileOpen));
        burger.setAttribute("aria-label", burger.getAttribute(mobileOpen ? "data-label-close" : "data-label-open"));
        $('[data-kc-icon="menu"]', burger).classList.toggle("hidden", mobileOpen);
        $('[data-kc-icon="close"]', burger).classList.toggle("hidden", !mobileOpen);
        setSolid();
      });
      $$("[data-kc-msec]", mobile).forEach(function (b) {
        b.addEventListener("click", function () {
          var open = b.getAttribute("aria-expanded") !== "true";
          $$("[data-kc-msec]", mobile).forEach(function (o) { o.setAttribute("aria-expanded", "false"); o.nextElementSibling.hidden = true; });
          b.setAttribute("aria-expanded", String(open));
          b.nextElementSibling.hidden = !open;
        });
      });
    }
    // Current section in the top nav.
    var here = location.pathname.replace(/\/$/, "") || "/";
    $$("nav[aria-label] > a[data-kc-nav]", header).forEach(function (a) {
      var p = new URL(a.href).pathname.replace(/\/$/, "");
      if (p && (here === p || here.indexOf(p + "/") === 0)) a.classList.add("kc-current");
    });
    $$("[data-kc-trigger]", header).forEach(function (t) {
      var base = t.getAttribute("data-kc-base"), p = (lang === "en" ? "" : "/" + lang) + base;
      if (here === p || here.indexOf(p + "/") === 0) t.classList.add("kc-current");
    });
    window.addEventListener("scroll", setSolid, { passive: true });
    setSolid();
  }

  /* ---------- Language menu ---------- */
  $$("[data-kc-lang]").forEach(function (box) {
    var btn = $("[data-kc-lang-btn]", box), menu = $("[data-kc-lang-menu]", box), chev = btn.querySelector("svg:last-child");
    var set = function (open) {
      menu.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      if (chev) chev.classList.toggle("rotate-180", open);
    };
    btn.addEventListener("click", function () { set(menu.hidden); });
    document.addEventListener("mousedown", function (e) { if (!box.contains(e.target)) set(false); });
    window.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  });

  /* ---------- Reveal on scroll ---------- */
  var rv = $$("[data-kc-rv]");
  if (reduce || !("IntersectionObserver" in window)) {
    rv.forEach(function (el) { el.classList.add("kc-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var d = e.target.getAttribute("data-kc-delay");
        if (d) e.target.style.transitionDelay = Math.min(+d, 1500) + "ms";
        e.target.classList.add("kc-in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -40px 0px" });
    rv.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Number tickers (count up once in view) ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    var tio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        tio.unobserve(e.target);
        var el = e.target, text = el.textContent, m = text.match(/[\d٠-٩][\d٠-٩,٬.٫]*/);
        if (!m) return;
        var digits = m[0].replace(/[٠-٩]/g, function (c) { return "٠١٢٣٤٥٦٧٨٩".indexOf(c); }).replace(/[,٬]/g, "").replace("٫", ".");
        var target = parseFloat(digits);
        if (!target) return;
        var dec = (digits.split(".")[1] || "").length, f = nf({ minimumFractionDigits: dec, maximumFractionDigits: dec });
        var pre = text.slice(0, m.index), post = text.slice(m.index + m[0].length), t0 = null;
        var step = function (ts) {
          t0 = t0 || ts;
          var k = Math.min(1, (ts - t0) / 1400), v = target * (1 - Math.pow(1 - k, 4));
          el.textContent = pre + f.format(v) + post;
          if (k < 1) requestAnimationFrame(step); else el.textContent = text;
        };
        requestAnimationFrame(step);
      });
    }, { rootMargin: "-40px" });
    $$("main span[class=\"tabular-nums\"]").forEach(function (s) { if (!s.closest("[data-kc-calc],[data-kc-flex],[data-kc-tabs],.kc-mock,[aria-hidden]")) tio.observe(s); });
  }

  /* ---------- Hero product shot: tilts flat as it scrolls in ---------- */
  $$("main [style*='perspective']").forEach(function (shot) {
    if (reduce) return;
    shot.classList.add("kc-tilt");
    var on = function () {
      var r = shot.getBoundingClientRect(), vh = window.innerHeight;
      var start = vh, end = vh / 2 - r.height / 2; // "start end" -> "center center"
      var p = Math.max(0, Math.min(1, (start - r.top) / (start - end)));
      shot.style.transform = "perspective(1200px) rotateX(" + (18 * (1 - p)).toFixed(2) + "deg) scale(" + (0.92 + 0.08 * p).toFixed(4) + ")";
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
  });

  /* ---------- Product tour (slider) ---------- */
  $$("[data-slider]").forEach(function (sec) {
    var ms = +sec.getAttribute("data-interval") || 5500, GAP = 24;
    var track = $("[data-track]", sec), view = track.parentElement;
    var slides = $$("[data-slide]", sec), tabs = $$("[data-tab]", sec), dots = $$("[data-dot]", sec);
    var n = slides.length, i = 0, hover = true, t = null, sign = rtl ? 1 : -1;
    var onTab = ["border-ink", "bg-ink", "text-white"], offTab = ["border-line", "bg-white", "text-muted", "hover:border-stone-300", "hover:text-ink"];
    // One progress fill, moved to the active dot.
    var fill = $("[data-dot] span", sec) || document.createElement("span");
    fill.className = "absolute inset-0 origin-left bg-brand-500 rtl:origin-right";
    fill.removeAttribute("style");
    fill.removeAttribute("data-kc-rv");
    // The animated pill behind the active tab: the tab itself carries bg-ink here.
    $$("[data-tab] > span.absolute", sec).forEach(function (p) { p.parentNode.removeChild(p); });
    track.style.transition = reduce ? "none" : "transform .6s cubic-bezier(.2,.8,.2,1)";
    slides.forEach(function (s) { s.style.transition = reduce ? "none" : "opacity .5s cubic-bezier(.2,.8,.2,1), transform .5s cubic-bezier(.2,.8,.2,1)"; });
    var place = function () {
      var w = slides[0].offsetWidth, cw = view.offsetWidth;
      track.style.transform = "translateX(" + sign * (i * (w + GAP) - (cw - w) / 2) + "px)";
    };
    var run = function () {
      clearTimeout(t);
      fill.style.transition = "none";
      var auto = !reduce && !hover;
      fill.style.transform = auto ? "scaleX(0)" : "scaleX(1)";
      if (!auto) return;
      void fill.offsetWidth;
      fill.style.transition = "transform " + ms + "ms linear";
      fill.style.transform = "scaleX(1)";
      t = setTimeout(function () { go(i + 1); }, ms);
    };
    var paint = function () {
      slides.forEach(function (s, j) {
        var on = j === i;
        s.style.opacity = on ? "1" : "0.35";
        s.style.transform = on ? "none" : "scale(0.95)";
        s.setAttribute("aria-hidden", String(!on));
        var a = $("a", s); if (a) a.tabIndex = on ? 0 : -1;
      });
      tabs.forEach(function (b, j) {
        var on = j === i;
        b.setAttribute("aria-selected", String(on));
        onTab.forEach(function (c) { b.classList.toggle(c, on); });
        offTab.forEach(function (c) { b.classList.toggle(c, !on); });
        var ic = $("svg", b);
        if (ic) { ic.classList.toggle("text-brand-300", on); ic.classList.toggle("text-stone-400", !on); }
      });
      dots.forEach(function (d, j) {
        var on = j === i;
        d.classList.toggle("w-10", on);
        d.classList.toggle("w-2", !on);
        d.classList.toggle("hover:bg-stone-300", !on);
      });
      if (dots[i]) dots[i].appendChild(fill);
      place();
      run();
    };
    var go = function (j) { i = ((j % n) + n) % n; paint(); };
    tabs.forEach(function (b) { b.addEventListener("click", function () { go(+b.getAttribute("data-tab")); }); });
    dots.forEach(function (b) { b.addEventListener("click", function () { go(+b.getAttribute("data-dot")); }); });
    slides.forEach(function (s, j) { s.addEventListener("click", function () { if (j !== i) go(j); }); });
    var prev = $("[data-prev]", sec), next = $("[data-next]", sec);
    if (prev) prev.addEventListener("click", function () { go(i - 1); });
    if (next) next.addEventListener("click", function () { go(i + 1); });
    view.addEventListener("mouseenter", function () { hover = true; run(); });
    view.addEventListener("mouseleave", function () { hover = false; run(); });
    // Swipe / drag, 60px threshold.
    var x0 = null;
    track.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
    window.addEventListener("pointerup", function (e) {
      if (x0 === null) return;
      var v = (e.clientX - x0) * sign; x0 = null;
      if (v > 60) go(i + 1); else if (v < -60) go(i - 1);
    });
    track.addEventListener("dragstart", function (e) { e.preventDefault(); });
    window.addEventListener("resize", place);
    paint();
    // Autoplay once the section is on screen.
    if ("IntersectionObserver" in window) {
      var so = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { so.disconnect(); hover = false; run(); } });
      so.observe(sec);
    } else { hover = false; run(); }
  });

  /* ---------- No-show calculator ---------- */
  $$("[data-kc-calc]").forEach(function (box) {
    var market = "eg", f = nf();
    var ins = {}; $$("[data-kc-in]", box).forEach(function (i) { ins[i.getAttribute("data-kc-in")] = i; });
    var ranges = { eg: { min: 100, max: 5000, step: 50, v: 800 }, sa: { min: 50, max: 2000, step: 10, v: 350 } };
    var cur = function () { return box.getAttribute(market === "eg" ? "data-cur-eg" : "data-cur-sa"); };
    var paint = function (i) {
      var pct = ((i.value - i.min) / (i.max - i.min)) * 100;
      i.style.background = "linear-gradient(to " + (rtl ? "left" : "right") + ", var(--color-brand-500) " + pct + "%, #e7e5e4 " + pct + "%)";
    };
    var out = function (k, v) { var el = $('[data-kc-out="' + k + '"]', box); if (el) el.textContent = f.format(Math.round(v)); };
    var update = function () {
      var visits = +ins.visits.value, rate = +ins.rate.value, value = +ins.value.value, loss = visits * (rate / 100) * value;
      $('[data-kc-show="visits"]', box).textContent = f.format(visits);
      $('[data-kc-show="rate"]', box).textContent = f.format(rate) + (lang === "ar" ? "٪" : "%");
      $('[data-kc-show="value"]', box).textContent = f.format(value) + " " + cur();
      $$("[data-kc-cur]", box).forEach(function (c) { c.textContent = cur(); });
      out("loss", loss); out("year", loss * 12); out("half", loss / 2);
      Object.keys(ins).forEach(function (k) { paint(ins[k]); });
    };
    Object.keys(ins).forEach(function (k) { ins[k].addEventListener("input", update); });
    $$("[data-kc-market]", box).forEach(function (b) {
      b.addEventListener("click", function () {
        market = b.getAttribute("data-kc-market");
        $$("[data-kc-market]", box).forEach(function (o) { $("[data-kc-pill]", o).classList.toggle("hidden", o !== b); });
        var r = ranges[market];
        ins.value.min = r.min; ins.value.max = r.max; ins.value.step = r.step; ins.value.value = r.v;
        update();
      });
    });
    update();
  });

  /* ---------- Pricing: country switch and flexible plan add-ons ---------- */
  $$("[data-country-switch]").forEach(function (sw) {
    var scope = sw.closest("section") || document;
    $$("[data-country-option]", sw).forEach(function (b) {
      b.addEventListener("click", function () {
        var c = b.getAttribute("data-country-option");
        $$("[data-country-option]", sw).forEach(function (o) {
          var on = o === b;
          o.setAttribute("aria-pressed", String(on));
          ["bg-ink", "text-white"].forEach(function (k) { o.classList.toggle(k, on); });
          ["text-muted", "hover:text-ink"].forEach(function (k) { o.classList.toggle(k, !on); });
        });
        $$("span[data-country]", scope).forEach(function (s) { s.hidden = s.getAttribute("data-country") !== c; });
      });
    });
  });
  $$("[data-kc-flex]").forEach(function (card) {
    var prices = JSON.parse(card.getAttribute("data-prices") || "{}");
    var on = { billing: true };
    var selCls = ["border-brand-400", "bg-brand-50", "text-ink"], offCls = ["border-line", "hover:border-brand-300"];
    var dotOn = ["bg-brand-500", "text-white"], dotOff = ["border", "border-line", "text-muted"];
    var money = function (c, v) { return nf({ style: "currency", currency: prices[c].c, maximumFractionDigits: 0 }).format(v); };
    var sum = function (c) { var s = prices[c].core; Object.keys(on).forEach(function (k) { if (on[k]) s += prices[c].m[k] || 0; }); return s; };
    // Each total span reads "<money><per month>": keep the text around the amount.
    var totals = $$("[data-kc-total] span[data-country]", card).map(function (s) {
      var c = s.getAttribute("data-country"), m = money(c, sum(c)), txt = s.textContent, k = txt.indexOf(m);
      return { el: s, c: c, pre: k >= 0 ? txt.slice(0, k) : "", post: k >= 0 ? txt.slice(k + m.length) : "" };
    });
    var update = function () {
      var n = 0;
      $$("[data-flex-module]", card).forEach(function (b) {
        var sel = !!on[b.getAttribute("data-flex-module")];
        if (sel) n++;
        b.setAttribute("aria-pressed", String(sel));
        selCls.forEach(function (c) { b.classList.toggle(c, sel); });
        offCls.forEach(function (c) { b.classList.toggle(c, !sel); });
        var dot = b.lastElementChild;
        dotOn.forEach(function (c) { dot.classList.toggle(c, sel); });
        dotOff.forEach(function (c) { dot.classList.toggle(c, !sel); });
        $('[data-kc-icon="on"]', b).classList.toggle("hidden", !sel);
        $('[data-kc-icon="off"]', b).classList.toggle("hidden", sel);
      });
      var count = $("[data-kc-count]", card); if (count) count.textContent = nf().format(n);
      totals.forEach(function (x) { x.el.textContent = x.pre + money(x.c, sum(x.c)) + x.post; });
    };
    $$("[data-flex-module]", card).forEach(function (b) {
      b.addEventListener("click", function () { var k = b.getAttribute("data-flex-module"); on[k] = !on[k]; update(); });
    });
  });

  /* ---------- Contact form: opens WhatsApp with the details ---------- */
  $$("form[data-kc-wa]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var url = form.getAttribute("data-kc-wa"), q = url.indexOf("?text=");
      var tpl = decodeURIComponent(url.slice(q + 6));
      var empty = form.getAttribute("data-kc-wa-empty");
      var text = tpl.replace(/\{(name|clinic|city|specialty|doctors|message)\}/g, function (_m, k) {
        var el = form.elements[k], v = el ? String(el.value || "").trim() : "";
        return v || (k === "message" ? empty : "-");
      });
      window.open(url.slice(0, q) + "?text=" + encodeURIComponent(text), "_blank", "noopener");
    });
  });

  /* ---------- Phone sticky CTA ---------- */
  var sticky = $("[data-kc-sticky]");
  if (sticky) {
    var onScroll = function () {
      var nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - 900;
      sticky.classList.toggle("kc-show", window.scrollY > 900 && !nearEnd);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
})();
