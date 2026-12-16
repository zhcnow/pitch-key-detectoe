#!/bin/sh
# 生成斗地主单文件网页 out/index.html（发布到 guandan/doudizhu/index.html）
set -e
cd "$(dirname "$0")"
GD=..
mkdir -p out
{
printf '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<meta http-equiv="Cache-Control" content="no-cache"><meta name="theme-color" content="#2a1a0d">\n<title>斗地主 · 好友局</title>\n<style>\n'
cat $GD/src/style.css
cat src/ddz.css
printf '</style></head><body><div id="app"></div>\n<script>\n'
cat $GD/src/i18n.js
cat $GD/src/i18n_more.js
cat src/i18n_ddz.js
cat src/tutorial_ddz.js
cat $GD/shared/switch.js
cat src/engine.js
cat src/game.js
printf '\n</script>\n<script>\n'
cat src/app.js
printf '\n</script></body></html>\n'
} > out/index.html
wc -c out/index.html
