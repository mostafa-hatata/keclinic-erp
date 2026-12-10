# UI libraries and design direction

The owner shared six sources. How each one is used:

| Source | What it is | Cost / licence | Use it for | Verdict |
|---|---|---|---|---|
| [Magic UI Pro](https://pro.magicui.design/#pricing) | 50+ landing sections, 9+ templates (SaaS, Startup, AI Agent...). Next.js, Tailwind, shadcn, Motion | **$199 one-time**, lifetime, commercial use allowed, no reselling of code | Marketing website: hero, features, pricing, testimonials sections. The SaaS template is the closest fit | Use. Needs a purchase by the owner. The free, open-source Magic UI components can be used meanwhile |
| [Animate UI](https://animate-ui.com/) | Animated drop-in replacements for shadcn/Radix primitives (tabs, switch, accordion, toast, sliding numbers, icons) | Source on GitHub; licence to confirm in repo before use | Dashboard: subtle motion on tabs, toasts, counters | Use. Best fit for the dashboard |
| [Uilora](https://www.uilora.com/) | 550+ copy-paste components for Next.js and React Native | Free tier allows commercial use; Pro ₹4,999, Ultimate ₹7,999 (30 landing templates), one-time | Extra website sections now, React Native components for the mobile app later | Use the free tier; Pro only if we miss something |
| [Uiverse](https://uiverse.io/) | Community UI snippets (buttons, loaders, cards) in HTML/CSS, Tailwind or React | Free for personal and commercial use | Small touches: loaders, empty states | Use sparingly |
| [Vengeance UI](https://www.vengenceui.com/templates) | Animated React components; templates are portfolio and blog only | Licence per GitHub repo, to confirm | Blog template for the website's articles (SEO) | Optional |
| [ForgeGUI](https://forgegui.com/) | AI generator for **game** assets (Roblox, Unity HUDs) | Credits | Nothing: it does not make web components | Skip |

## Rules so the result stays friendly
1. **Motion only where it helps**: confirming an action, showing a change of state, guiding the eye. No motion on data tables. Respect `prefers-reduced-motion`.
2. **RTL first**: these libraries are built left-to-right. Every component we import is checked in Arabic; arrows, slide directions and icons are mirrored.
3. **One look**: shadcn tokens (colours, radius, spacing) defined once in `packages/ui`; library components are restyled to the tokens, not mixed.
4. **Website can be bold, dashboard stays calm**: heavy effects (particles, 3D, marquee) on the marketing site only.
5. **Accessible**: 44px touch targets, visible focus, contrast AA, works on a phone.

## Brand (decided 10 Dec 2026, from the KeFamily KeClinic page and the sister sites)
- **Colour**: KeClinic's amber/gold (`#a16207 → #f59e0b` gradient on kefamily.online/companies/keclinic). Primary buttons are golden with dark text (`#1a1400`), like KeFamily's. Dark "night" surfaces (`#0b0b10`) for heroes and the app sidebar, as on KePixel, KeChat and KeMarq.
- **Font**: Readex Pro (Arabic + Latin), the font of kefamily.online and kemarq.net. Self-hosted with `@fontsource-variable/readex-pro`, so builds need no network.
- **Mark**: a calendar-plus in the amber gradient; the wordmark is always Latin "KeClinic" (light "Ke", bold "Clinic"), like the sister products.
- **Website pattern** (from the sister sites): dark hero with grid and glow, pill eyebrow badges, tight bold headlines, product illustrations drawn in HTML with "numbers are examples" captions, marquees, bento grids, floating WhatsApp button, AR/EN switch.
- **App pattern**: dark collapsible sidebar with amber active marker, top bar with ⌘K command palette, alerts and a "New" menu, bottom tab bar on phones, getting-started checklist on the dashboard until the clinic is set up.

## Where each library is used now
- Magic UI (MIT, adapted in `apps/web/src/components/magic`): marquee, animated beam, border beam, blur fade, number ticker, word rotate, orbiting circles, spotlight (magic) card, browser frame.
- Animate UI (MIT + Commons Clause, patterns only): animated active highlight in the sidebar and command palette, dialog motion. The npm package needs motion 14 and Radix, so its patterns were rebuilt on our motion 15 instead of installing it.
- Uiverse / Uilora: not used yet; nothing missing that they'd add.
- Website prices live in one place: `PRICES` in `apps/web/src/lib/site.ts` (null shows "launch price").
