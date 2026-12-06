#!/usr/bin/env bash
set -euo pipefail
SRC=/home/sea/projetos/quintal-cronico/assets/substack
OUT=/home/sea/projetos/quintal-cronico/p05-artefato/assets
TMP="${TMPDIR:-/tmp}/p05-recortes"
mkdir -p "$TMP"
mascara() {
  local CW=$1 CH=$2 inset=$3 seed=$4 amp=$5 saida=$6
  magick -size ${CW}x${CH} xc:black -fill white -draw "rectangle $inset,$inset $((CW-inset-1)),$((CH-inset-1))" -blur 0x6 \
    \( -size ${CW}x${CH} xc:gray50 -seed $seed +noise Random -colorspace Gray -blur 0x14 -auto-level \) \
    -compose Mathematics -define compose:args="0,$amp,1,-$(echo "$amp/2" | bc -l)" -composite \
    \( -size ${CW}x${CH} xc:gray50 -seed $((seed+5)) +noise Random -colorspace Gray -blur 0x1.6 -auto-level \) \
    -compose Mathematics -define compose:args="0,0.7,1,-0.35" -composite \
    -threshold 50% -morphology Open Disk:1.5 "$saida"
}
recorte() {
  local nome=$1 capa=$2 geo=$3 largura=$4 seed=$5
  magick "$SRC/$capa.webp" -crop "$geo" +repage -resize "${largura}x" "$TMP/$nome-img.png"
  local W H
  W=$(magick identify -format %w "$TMP/$nome-img.png")
  H=$(magick identify -format %h "$TMP/$nome-img.png")
  local CW=$((W+36)) CH=$((H+36))
  mascara $CW $CH 10 $seed 0.9 "$TMP/$nome-mext.png"
  mascara $CW $CH 22 $((seed+31)) 0.8 "$TMP/$nome-mint.png"
  magick -size ${CW}x${CH} xc:'#ECE6DA' -seed $seed -attenuate 0.25 +noise Gaussian "$TMP/$nome-mext.png" -alpha off -compose CopyOpacity -composite "$TMP/$nome-papel.png"
  magick "$TMP/$nome-img.png" -bordercolor black -border 18 "$TMP/$nome-mint.png" -alpha off -compose CopyOpacity -composite "$TMP/$nome-imgm.png"
  magick "$TMP/$nome-imgm.png" "$TMP/$nome-papel.png" -compose DstOver -composite -quality 84 -define webp:alpha-quality=90 "$OUT/recorte-$nome.webp"
  echo "$nome $(magick identify -format '%wx%h %[colorspace]' "$OUT/recorte-$nome.webp")"
}
recorte cavalo samarcanda 500x700+0+260 420 11
recorte bustos artefato-bidimensional 680x380+100+120 520 23
recorte boca operacao-boquinha-de-siri 760x300+70+770 520 37
recorte relogio transgressao 560x400+0+0 400 41
recorte olho deja-vu 400x400+500+100 320 53
recorte caveira transgressao 320x360+290+250 280 67
recorte peixe artefato-bidimensional 380x360+520+760 320 71
recorte coracoes transgressao 280x340+620+0 230 83
recorte escada pais-dos-sonhos 380x460+300+200 300 97
recorte rosas samarcanda 520x560+380+0 360 101
recorte bolhas presente 400x400+0+0 300 113
recorte mao o-translucido-processo-de-morrer 420x420+300+500 300 127
magick /home/sea/projetos/quintal-cronico/assets/substack/logo-substack.png -resize 360x -quality 86 "$OUT/selo-substack.webp"
magick -size 256x256 xc:gray50 -seed 5 +noise Gaussian -colorspace Gray -blur 0x0.7 -level 35%,65% -quality 80 "$OUT/grao-papel.webp"
