#!/bin/sh
# 生成麻将单文件网页 out/index.html（发布到 guandan/majiang/index.html）
set -e
cd "$(dirname "$0")"
GD=..
mkdir -p out
{
printf '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<meta http-equiv="Cache-Control" content="no-cache"><meta name="theme-color" content="#132a14">\n<title>麻将 · 好友局</title>\n<style>\n'
cat $GD/src/style.css
cat src/mj.css
printf '</style></head><body><div id="app"></div>\n<script>\n'
cat $GD/src/i18n.js
cat $GD/src/i18n_more.js
cat src/i18n_mj.js
cat src/tutorial_mj.js
cat $GD/shared/switch.js
cat $GD/shared/tally.js
cat src/engine.js
cat src/game.js
cat src/lzengine.js
cat src/lzgame.js
printf '\n</script>\n<script>\n'
cat src/app.js
printf '\n</script></body></html>\n'
} > out/index.html
wc -c out/index.html
