#!/usr/bin/env bash
set -e
cd /home/user/rooted-vitality-store
IMG=assets/img
BRAND_GREEN="#2F4F3B"
LOGO_GREEN="#234B36"
CREAM="#FAF8F5"
INK="#22302A"
TERRA="#A54332"
GOLD="#C78933"
GOLDLT="#E7BD74"

# Pre-render the REAL brand marks (no generated artwork)
convert "$IMG/brand-avatar.png" -resize 300x300 /tmp/av.png
convert "$IMG/brand-wordmark.png" -resize x84 /tmp/wm.png

# Text labels (precise placement via label compositing)
mklabel() { # txt color font pts out
  convert -background none -fill "$2" -font "$3" -pointsize "$4" label:"$1" "$5"
}
mklabel "THE 14-DAY MEAL MAP" "$TERRA" Helvetica-Bold 26 /tmp/eyebrow.png
mklabel "14 Days."              "$INK"   Palatino-Bold 78 /tmp/h1.png
mklabel "Zero Guesswork."       "$INK"   Palatino-Bold 78 /tmp/h2.png
mklabel "A food-first meal map — clean-label grocery list," "$INK" Helvetica 27 /tmp/s1.png
mklabel "smart swaps & a label-reading guide."              "$INK" Helvetica 27 /tmp/s2.png
mklabel "ROOTED VITALITY CO."   "$CREAM" Helvetica-Bold 20 /tmp/cap.png
mklabel "$12"                   "$CREAM" Helvetica-Bold 56 /tmp/price.png
mklabel "WORLD-CLASS"           "$GOLDLT" Helvetica-Bold 16 /tmp/wc1.png
mklabel "VALUE"                 "$GOLDLT" Helvetica-Bold 16 /tmp/wc2.png

# ============ COVER 1280x720 (landscape banner) ============
convert -size 1280x720 xc:"$CREAM" \
  -fill "$BRAND_GREEN" -draw "roundRectangle 44,44 484,556 30,30" \
  -fill "$CREAM"       -draw "roundRectangle 120,150 408,450 24,24" \
  -stroke "$GOLD" -strokewidth 3 -fill none -draw "roundRectangle 120,150 408,450 24,24" \
  -fill "$LOGO_GREEN"  -draw "rectangle 0,600 1280,720" \
  -fill "$TERRA"       -draw "circle 1075,540 1075,448" \
  -fill "$GOLD"        -draw "rectangle 540,158 770,164" \
  /tmp/cover_base.png
convert /tmp/cover_base.png \
  /tmp/av.png      -gravity northwest -geometry +154+190 -composite \
  /tmp/cap.png     -gravity northwest -geometry +150+478 -composite \
  /tmp/eyebrow.png -gravity northwest -geometry +540+120 -composite \
  /tmp/h1.png      -gravity northwest -geometry +536+178 -composite \
  /tmp/h2.png      -gravity northwest -geometry +536+258 -composite \
  /tmp/s1.png      -gravity northwest -geometry +540+368 -composite \
  /tmp/s2.png      -gravity northwest -geometry +540+404 -composite \
  /tmp/price.png   -gravity northwest -geometry +1052+506 -composite \
  /tmp/wc1.png     -gravity northwest -geometry +1037+572 -composite \
  /tmp/wc2.png     -gravity northwest -geometry +1072+592 -composite \
  /tmp/wm.png      -gravity northwest -geometry +440+618 -composite \
  "$IMG/gumroad-cover.png"

# ============ THUMBNAIL 1080x1080 (square) ============
convert "$IMG/brand-avatar.png" -resize 130x130 /tmp/avt.png
mklabel "THE 14-DAY MEAL MAP" "$TERRA" Helvetica-Bold 30 /tmp/teyebrow.png
mklabel "14 Days."        "$INK" Palatino-Bold 86 /tmp/th1.png
mklabel "Zero Guesswork." "$INK" Palatino-Bold 86 /tmp/th2.png
mklabel "Clean-label grocery list · smart swaps" "$INK" Helvetica 30 /tmp/ts1.png
mklabel "$12" "$CREAM" Helvetica-Bold 60 /tmp/tprice.png
mklabel "WORLD-CLASS VALUE" "$GOLDLT" Helvetica-Bold 17 /tmp/twc.png

convert -size 1080x1080 xc:"$CREAM" \
  -fill "$LOGO_GREEN" -draw "rectangle 0,948 1080,1080" \
  -fill "$TERRA"      -draw "circle 858,720 858,612" \
  -stroke "$GOLD" -strokewidth 4 -fill none -draw "circle 119,119 119,47" \
  -fill "$GOLD"  -draw "rectangle 250,290 560,296" \
  /tmp/thumb_base.png
convert /tmp/thumb_base.png \
  /tmp/avt.png     -gravity northwest -geometry +54+54 -composite \
  /tmp/teyebrow.png -gravity northwest -geometry +250+250 -composite \
  /tmp/th1.png      -gravity northwest -geometry +244+318 -composite \
  /tmp/th2.png      -gravity northwest -geometry +244+408 -composite \
  /tmp/ts1.png      -gravity northwest -geometry +250+528 -composite \
  /tmp/tprice.png   -gravity northwest -geometry +828+686 -composite \
  /tmp/twc.png      -gravity northwest -geometry +800+760 -composite \
  /tmp/wm.png       -gravity northwest -geometry +340+966 -composite \
  "$IMG/gumroad-thumbnail.png"

echo "OK: gumroad cover + thumbnail rebuilt (cream editorial style)"
identify -format "%f %wx%h\n" "$IMG/gumroad-cover.png" "$IMG/gumroad-thumbnail.png"
