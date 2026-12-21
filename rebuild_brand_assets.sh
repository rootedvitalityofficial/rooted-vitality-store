#!/usr/bin/env bash
set -e
cd /home/user/rooted-vitality-store
IMG=assets/img
GREEN="#234B36"   # exact green used by the real Wordmark + Avatar (so they blend seamlessly)
CREAM="#FAF7F2"
GOLD="#E7BD74"

# Pre-resize the REAL wordmark for compositing (avoids the `\(` delegate failure)
convert "$IMG/brand-wordmark.png" -resize 820x /tmp/wm_og.png
convert "$IMG/brand-wordmark.png" -resize 920x /tmp/wm_cover.png
convert "$IMG/brand-wordmark.png" -resize 760x /tmp/wm_thumb.png

# --- PWA + favicon icons: derived from the REAL Avatar (cream mark on green) ---
convert "$IMG/brand-avatar.png" -resize 192x192 "$IMG/icon-192.png"
convert "$IMG/brand-avatar.png" -resize 512x512 "$IMG/icon-512.png"
convert "$IMG/brand-avatar.png" -resize 512x512 "$IMG/icon-512-maskable.png"

# favicon.svg = embedded real avatar (faithful to the brand mark; no generated artwork)
B64=$(base64 -w0 "$IMG/brand-avatar.png")
cat > "$IMG/favicon.svg" <<SVG
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="512" height="512">
<image width="1024" height="1024" href="data:image/png;base64,${B64}"/>
</svg>
SVG

# --- OG image 1200x630 (brand-level social share) ---
convert -size 1200x630 xc:${GREEN} \
  /tmp/wm_og.png -gravity center -geometry +0-70 -composite \
  -fill "${CREAM}" -font DejaVu-Serif -pointsize 40 -gravity center -annotate +0+90 "Calm, clinical, plant-forward nutrition" \
  -fill "${GOLD}"  -font DejaVu-Serif -pointsize 32 -gravity center -annotate +0+150 "rootedvitality.store" \
  "$IMG/og-image.png"

# --- Gumroad cover 1400x1400 (punchier value hook; $12 USD confirmed) ---
convert -size 1400x1400 xc:${GREEN} \
  /tmp/wm_cover.png -gravity center -geometry +0-350 -composite \
  -fill "${CREAM}" -font DejaVu-Serif -pointsize 66 -gravity center -annotate +0-110 "14 Days. Zero Guesswork." \
  -fill "${GOLD}"  -font DejaVu-Serif -pointsize 30 -gravity center -annotate +0-10 "A food-first meal map with a clean-label grocery list," \
  -fill "${GOLD}"  -font DejaVu-Serif -pointsize 30 -gravity center -annotate +0+30 "smart swaps & a label-reading guide." \
  -fill "${CREAM}" -font DejaVu-Serif -pointsize 46 -gravity center -annotate +0+140 "\$12 · world-class value" \
  "$IMG/gumroad-cover.png"

# --- Gumroad thumbnail 1200x1200 (punchier) ---
convert -size 1200x1200 xc:${GREEN} \
  /tmp/wm_thumb.png -gravity center -geometry +0-260 -composite \
  -fill "${CREAM}" -font DejaVu-Serif -pointsize 58 -gravity center -annotate +0-30 "14-Day Meal Map" \
  -fill "${GOLD}"  -font DejaVu-Serif -pointsize 40 -gravity center -annotate +0+180 "\$12 · world-class value" \
  "$IMG/gumroad-thumbnail.png"

# Remove the unreferenced self-generated variant (root cause of the "logo keeps changing" look)
rm -f "$IMG/favicon-light.svg"

echo "OK: brand assets rebuilt from the real Drive logo"
ls -la "$IMG"/favicon.svg "$IMG"/icon-*.png "$IMG"/og-image.png "$IMG"/gumroad-*.png
