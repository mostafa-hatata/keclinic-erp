/* KeClinic on WordPress: the site's interactive parts without React (header menus, reveal on scroll,
   product tour, calculator, pricing toggles, contact form, sticky CTA, number tickers). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rtl = document.documentElement.dir === "rtl";
  var lang = document.documentElement.lang === "ar" ? "ar" : "en";
  var nf = function (opts) { return new Intl.NumberFormat(lang === "ar" ? "ar-EG" : "en-US", opts); };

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
      var base = t.getAttribute("data-kc-base"), p = (lang === "ar" ? "/ar" : "") + base;
      if (here === p || here.indexOf(p + "/") === 0) t.classList.add("kc-current");
    });
    window.addEventListener("scroll", setSolid, { passive: true });
    setSolid();
  }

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

  /* ---------- Product tour ---------- */
  $$("[data-kc-tabs]").forEach(function (tabs) {
    var section = tabs.closest("section"), stage = $("[data-kc-stage]", section);
    var ms = +(stage && stage.getAttribute("data-ms")) || 6500;
    var btns = $$("[data-kc-tab]", tabs), i = 0, paused = false, t = null;
    section.style.setProperty("--kc-ms", ms + "ms");
    var swap = function (el, on) {
      (el.getAttribute("data-off") || "").split(" ").forEach(function (c) { c && el.classList.toggle(c, !on); });
      (el.getAttribute("data-on") || "").split(" ").forEach(function (c) { c && el.classList.toggle(c, on); });
    };
    var go = function (n) {
      i = (n + btns.length) % btns.length;
      btns.forEach(function (b, j) {
        var on = j === i;
        b.setAttribute("aria-selected", String(on));
        swap(b, on);
        var ic = $("svg[data-on]", b); if (ic) swap(ic, on);
        b.classList.remove("kc-run");
      });
      $$("[data-kc-text]", section).forEach(function (p) { p.hidden = +p.getAttribute("data-kc-text") !== i; });
      $$("[data-kc-mock]", section).forEach(function (p) { p.classList.toggle("kc-on", +p.getAttribute("data-kc-mock") === i); });
      schedule();
    };
    var schedule = function () {
      clearTimeout(t);
      if (paused || reduce) return;
      var b = btns[i];
      void b.offsetWidth; // restart the progress bar
      b.classList.add("kc-run");
      t = setTimeout(function () { go(i + 1); }, ms);
    };
    var pause = function (p) { paused = p; if (p) { clearTimeout(t); btns.forEach(function (b) { b.classList.remove("kc-run"); }); } else schedule(); };
    btns.forEach(function (b, j) { b.addEventListener("click", function () { paused = true; go(j); pause(true); }); });
    [tabs, stage].forEach(function (el) {
      if (!el) return;
      el.addEventListener("mouseenter", function () { pause(true); });
      el.addEventListener("mouseleave", function () { pause(false); });
    });
    // Start when the section is on screen.
    if ("IntersectionObserver" in window) {
      var so = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { so.disconnect(); schedule(); } });
      so.observe(section);
    } else schedule();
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
  $$("[data-kc-pricing]").forEach(function (wrap) {
    $$("[data-kc-set-country]", wrap).forEach(function (b) {
      b.addEventListener("click", function () {
        var c = b.getAttribute("data-kc-set-country");
        $$("[data-kc-country]", wrap).forEach(function (d) { d.hidden = d.getAttribute("data-kc-country") !== c; });
        $$("[data-kc-country]:not([hidden]) [data-kc-rv]", wrap).forEach(function (el) { el.classList.add("kc-in"); });
      });
    });
  });
  $$("[data-kc-flex]").forEach(function (card) {
    var cur = card.getAttribute("data-currency"), core = +card.getAttribute("data-core");
    var money = nf({ style: "currency", currency: cur, maximumFractionDigits: 0 });
    var on = { billing: true };
    var selCls = ["border-brand-400", "bg-brand-50", "text-ink"], offCls = ["border-line", "hover:border-brand-300"];
    var dotOn = ["bg-brand-500", "text-white"], dotOff = ["border", "border-line", "text-muted"];
    var update = function () {
      var sum = core, n = 0;
      $$("[data-kc-mod]", card).forEach(function (b) {
        var k = b.getAttribute("data-kc-mod"), sel = !!on[k];
        if (sel) { sum += +b.getAttribute("data-price"); n++; }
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
      var total = $("[data-kc-total]", card); if (total) total.textContent = total.getAttribute("data-tpl").replace("{n}", money.format(sum));
    };
    $$("[data-kc-mod]", card).forEach(function (b) {
      b.addEventListener("click", function () { var k = b.getAttribute("data-kc-mod"); on[k] = !on[k]; update(); });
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
