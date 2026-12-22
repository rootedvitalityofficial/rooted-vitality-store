# Rooted Vitality Co. — Open-Source Website

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/rootedvitalityofficial/rooted-vitality-store/actions/workflows/vercel-deploy.yml/badge.svg)](https://github.com/rootedvitalityofficial/rooted-vitality-store/actions/workflows/vercel-deploy.yml)
[![Static Site](https://img.shields.io/badge/site-static%20HTML%2FCSS%2FJS-8ba888)](https://www.rootedvitality.store)
[![Deployed on Vercel](https://img.shields.io/badge/deployed-Vercel-000000?logo=vercel&logoColor=white)](https://www.rootedvitality.store)

The full source of **[rootedvitality.store](https://www.rootedvitality.store)** — a calm, botanical-luxury wellness site with four interactive tools, an editorial library, and a strict SEO/indexing setup. Built as hand-authored HTML/CSS/JS with **no runtime framework**, so it loads fast, audits cleanly, and is easy to contribute to.

> **Why open source?** Transparency builds trust. The same code you can read is the code that runs the site — including our editorial and disclaimer policy.

---

## Live tools (all client-side, zero backend)

| Tool | What it does |
|---|---|
| 🔍 **Label Scanner** | Paste a label or scan a barcode (ZXing) → real product data from the open **Open Food Facts** database, traffic-light grading, and a side-by-side comparison tray |
| 🧠 **Gut Trigger Quiz** | 4 questions → instant, personalized next step (free 3-Day or full 14-Day Meal Map) |
| 🌬️ **Bloating Reset Timer** | Guided 3-minute 4-4-6 breathing timer with on-screen stages |
| 🗓️ **3-Day Meal Map** | Free printable meal-plan funnel |

Plus: **8+ article blog**, **7 diet-plan guides**, an FTC-disclosed **essentials** affiliate hub, full **legal pages**, EN/ES **i18n**, PWA offline support, and static full-text search (**PageFind**).

## Tech stack

- **Hand-authored static HTML / CSS / JS** — no React, no Tailwind CDN, no build-time framework
- **Node.js build script** ([`build.mjs`](build.mjs)) → copies to `public/`, runs PageFind indexing
- **PageFind** — zero-dependency static search
- **Workbox** — service-worker offline support
- **Vercel** — hosting, CDN, automatic deploys
- Interactive tools run **100 % in the browser** (camera barcode scanning via ZXing, no servers, no paid APIs)

## Getting started

```bash
git clone https://github.com/<your-org>/rooted-vitality-store.git
cd rooted-vitality-store
npm install          # dev deps: pagefind, playwright, workbox-cli
npm run build        # -> public/ (static site + search index)
npx serve public     # or any static file server
```

Deploy: connect the repo to Vercel with **Output Directory = `public`** and root directory = repo root.

**CI:** every push/PR runs GitHub Actions validation — `node --check` on the JS entry points, a SHA-256 integrity manifest over the 17 core production files, and `release.mjs --check`. Production publishing runs via the Vercel CLI (`node build.mjs` → `vercel deploy --prod`); the API-based deploy job is intentionally `workflow_dispatch`-only.

## Project structure

```
rooted-vitality-store/
├── index.html               # Homepage (hero, quiz teaser, tools, articles)
├── blog/                    # Editorial articles (YMYL-aware schema + disclaimers)
├── diet-plans/              # Meal-system guides (pillar + cluster internal linking)
├── tools/
│   ├── label-scanner/       # Open Food Facts + ZXing barcode scanner
│   ├── gut-quiz/            # 4-question trigger quiz
│   └── bloating-timer/      # 4-4-6 breathing timer
├── essentials/              # FTC-disclosed affiliate hub
├── legal/                   # Privacy · Terms · Refund policy
├── assets/css/styles.css    # Single design system (CSS custom properties)
├── assets/js/site.js        # Global behavior: reveals, i18n, search, leads
├── assets/js/tools.js       # All four interactive tools
├── build.mjs                # Static build + PageFind index
├── robots.txt               # Crawl rules + sitemap pointer
├── sitemap.xml              # 29 canonical URLs (www host)
└── vercel.json              # Security headers
```

## SEO & indexing

- **Canonical host:** `https://www.rootedvitality.store` (apex 308-redirects to www; every canonical, `og:url`, and sitemap entry agrees)
- **`sitemap.xml`** — all indexable URLs with `lastmod`
- **`robots.txt`** — allow-all + sitemap pointer
- **IndexNow** — instant indexing ping for Bing/Yandex; key hosted at `/<key>.txt` (see repo root)
- **Schema:** `Article`, `FAQPage`, `Organization` structured data; YMYL pages carry clinician disclaimers
- **Google Search Console** — submit `https://www.rootedvitality.store/sitemap.xml`

## Contributing

Issues and pull requests are welcome. Please keep the stack dependency-light (no runtime frameworks), preserve the single-disclaimer-per-page rule on content pages, and avoid adding paid API dependencies.

## Disclaimer

This site publishes **educational nutrition and wellness information only**. It is not medical advice and is not a diagnosis, treatment, or substitute for care from a qualified healthcare provider.

## License

[MIT](LICENSE) © 2026 Rooted Vitality Co.
