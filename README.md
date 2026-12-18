# Rooted Vitality Co. — Storefront

A calm, botanical-luxury static storefront for `https://rootedvitality.store`.
Built as hand-authored HTML/CSS/JS — **no runtime framework, no Tailwind CDN** —
so it loads fast and is easy to audit. All interactive tools run 100% client-side.

## Structure
```
rooted-vitality-store/
├── index.html                  # Flagship storefront (all sections + tools)
├── gut-reset/index.html        # Product page ($0 / $19 / $39)
├── tools/
│   ├── label-scanner/index.html # Sage AI Ingredient Label Scanner
│   ├── gut-quiz/index.html      # 4-question Gut Trigger Quiz
│   └── bloating-timer/index.html# 3-minute Emergency Bloating Reset
├── essentials/index.html        # Curated affiliate hub (FTC disclosed)
├── legal/
│   ├── privacy/index.html
│   ├── terms/index.html
│   └── refund-policy/index.html
├── assets/
│   ├── css/styles.css           # All styling (compact, no CDN)
│   ├── js/site.js               # SITE_CONFIG + nav, reveal, CTA, FAQ, share
│   ├── js/tools.js              # Scanner, quiz, timer logic
│   └── img/favicon.svg, og-image.svg
├── robots.txt
├── sitemap.xml
└── vercel.json                  # Security headers
```

## Configure before going live
Open `assets/js/site.js` and fill `SITE_CONFIG`:
- `checkout.freebie / gutReset19 / gutReset39` → your Gumroad / Payhip URLs
- `affiliate.*` → your affiliate links
- `demoVideoUrl` → a YouTube/mp4 URL for the 30s demo slot

Checkout buttons fall back to `/gut-reset/` until real URLs are set.

## Brand
Palette: Warm Cream `#FAF8F5`, Deep Sage `#2F4F3B`, Soft Sage `#E5EFE8`,
Ochre Gold `#C78933`, Terracotta `#BE5248`. Fonts: Playfair Display + DM Sans.
All artwork is original inline SVG (logo mark, hero botanicals, icons) — no stock photos.

## Privacy
The Sage scanner, quiz, and timer process input locally in the browser.
Nothing pasted is transmitted to a server. Saved scans use `localStorage` only.

## Deploy
Deploy the folder to the Vercel project `prj_w1oX5VZ1jS2CvP2WkU7ybvMrK27n`
(e.g., connected GitHub repo, or a file deployment). `vercel.json` applies
security headers globally.
