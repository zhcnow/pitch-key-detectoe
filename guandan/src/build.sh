#!/bin/sh
# 生成单文件网页 out/index.html
set -e
cd "$(dirname "$0")"
mkdir -p out
{
printf '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<meta http-equiv="Cache-Control" content="no-cache"><meta name="theme-color" content="#0f2a2e">\n<title>掼蛋 · 好友局</title>\n<style>\n'
cat src/style.css
printf '</style></head><body><div id="app"></div>\n<script>\n'
cat npm/node_modules/peerjs/dist/peerjs.min.js | sed 's#//\# sourceMappingURL=.*##'
printf '\n</script>\n<script>\n'
cat npm/node_modules/qrcode-generator/qrcode.js
printf '\n'
cat src/i18n.js
cat src/i18n_more.js
cat src/tutorial.js
cat src/tutorial_more.js
cat src/tutorial_score.js
cat src/engine.js
cat shared/switch.js
cat shared/tally.js
printf '\n</script>\n<script>\n'
cat src/app.js
printf '\n</script></body></html>\n'
} > out/index.html
wc -c out/index.html
