// Browser helpers for tutorial recordings: a visible cursor that glides to each
// target, click ripples, slow typing and a soft spotlight, so viewers can follow.

export const CURSOR_SCRIPT = `
(() => {
  const css = \`
    nextjs-portal, [data-nextjs-toast], [data-next-badge-root] { display: none !important; }
    #kc-cursor { position: fixed; left: 0; top: 0; width: 26px; height: 26px; z-index: 2147483647; pointer-events: none;
      transition: transform 700ms cubic-bezier(.3,.7,.2,1); filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); }
    .kc-ripple { position: fixed; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 999px; z-index: 2147483646;
      pointer-events: none; border: 3px solid rgba(245,158,11,.9); animation: kc-rip 600ms ease-out forwards; }
    @keyframes kc-rip { from { transform: scale(.3); opacity: 1 } to { transform: scale(1.4); opacity: 0 } }
    .kc-spot { position: fixed; z-index: 2147483645; pointer-events: none; border-radius: 14px;
      box-shadow: 0 0 0 4px rgba(245,158,11,.85), 0 0 0 9999px rgba(15,15,20,.28); transition: all 400ms ease; }
  \`;
  function boot() {
    if (document.getElementById('kc-cursor')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'kc-cursor';
    c.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2l15 9-6.5 1.6L16 20l-3 1.4-3.4-7.3L4 18z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    const p = JSON.parse(sessionStorage.getItem('kc-cur') || '[640,360]');
    c.style.transition = 'none'; c.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
    document.body.appendChild(c);
    requestAnimationFrame(() => (c.style.transition = ''));
  }
  window.__kcMove = (x, y) => { boot(); sessionStorage.setItem('kc-cur', JSON.stringify([x, y]));
    document.getElementById('kc-cursor').style.transform = 'translate(' + (x - 4) + 'px,' + (y - 2) + 'px)'; };
  window.__kcRipple = (x, y) => { const r = document.createElement('div'); r.className = 'kc-ripple';
    r.style.left = x + 'px'; r.style.top = y + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 700); };
  window.__kcSpot = (b) => { let s = document.querySelector('.kc-spot');
    if (!b) { s && s.remove(); return; }
    if (!s) { s = document.createElement('div'); s.className = 'kc-spot'; document.body.appendChild(s); }
    Object.assign(s.style, { left: b.x - 8 + 'px', top: b.y - 8 + 'px', width: b.width + 16 + 'px', height: b.height + 16 + 'px' }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function helpers(page, base) {
  const loc = (t) => (typeof t === "string" ? page.locator(t).first() : t);
  async function point(target) {
    const l = loc(target);
    await l.scrollIntoViewIfNeeded();
    const b = await l.boundingBox();
    if (!b) throw new Error("not visible: " + target);
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.evaluate(([x, y]) => window.__kcMove(x, y), [x, y]);
    await sleep(750);
    return { l, x, y };
  }
  const h = {
    page,
    sleep,
    async goto(path) {
      await page.goto(base + path, { waitUntil: "networkidle" });
      await sleep(400);
    },
    point,
    async click(target, { wait = 500 } = {}) {
      const { l, x, y } = await point(target);
      await page.evaluate(([x, y]) => window.__kcRipple(x, y), [x, y]);
      await l.click();
      await sleep(wait);
    },
    async type(target, text, { delay = 70 } = {}) {
      const { l, x, y } = await point(target);
      await page.evaluate(([x, y]) => window.__kcRipple(x, y), [x, y]);
      await l.click();
      await l.fill("");
      await l.pressSequentially(String(text), { delay });
      await sleep(250);
    },
    async select(target, option) {
      const { l, x, y } = await point(target);
      await page.evaluate(([x, y]) => window.__kcRipple(x, y), [x, y]);
      await l.selectOption(option);
      await sleep(500);
    },
    async spot(target, ms = 1500) {
      const l = loc(target);
      await l.scrollIntoViewIfNeeded();
      const b = await l.boundingBox();
      await page.evaluate((b) => window.__kcSpot(b), b);
      await sleep(ms);
      await page.evaluate(() => window.__kcSpot(null));
    },
    async scroll(y, ms = 900) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: "smooth" }), y);
      await sleep(ms);
    },
  };
  return h;
}
