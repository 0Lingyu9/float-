#!/usr/bin/env bash
# float 合并版：检测并应用上游（doremy.float.phone）更新
#
#   ./update-upstream.sh          只检测，列出这次改了什么，不动任何文件
#   ./update-upstream.sh --apply  真正应用并推送
#
# 依赖：git、curl、jq
# Termux 首次准备：pkg install git jq

set -euo pipefail

UPSTREAM="Zyxxx1203/doremy.float.phone"
BASE_FILE=".upstream-baseline"     # 上次合并到的上游提交
DEFAULT_BASE="f7be18f9bbacac3d71984aded50ba75fb08a4972"  # 当前这版已含的上游位置
APPLY=0
[ "${1:-}" = "--apply" ] && APPLY=1

# 我本地改过、不能被上游直接覆盖的文件
PROTECTED="
styles/phone-shell.css
lib/shortcut-command-client.ts
next.config.mjs
app/globals.css
lib/server/supabase-rest.ts
"

cd "$(cd "$(dirname "$0")" && pwd)"

need() { command -v "$1" >/dev/null 2>&1 || { echo "✗ 缺 $1，先跑：pkg install $2"; exit 1; }; }
need git git
need curl curl
need jq jq

# 本地指针可能指向一个还没下载下来的提交（例如提交是在网页上做的），
# 这时 git 会报 broken/unknown revision。先 fetch 一次把对象补齐再说。
if ! git rev-parse --verify -q HEAD >/dev/null 2>&1; then
  echo "  本地缺少提交对象，先从远端补齐…"
  git fetch origin --prune
fi

# ── 1. 上游最新提交（ls-remote 只问一个 SHA，不下载仓库） ─────
LATEST="$(git ls-remote "https://github.com/${UPSTREAM}.git" HEAD 2>/dev/null | cut -f1 | tr -d " \r\n")"
[ -n "$LATEST" ] || { echo "✗ 取不到上游信息，检查网络"; exit 1; }

# ── 2. 和基线比：一样就没事可做 ───────────────────────────────
if [ -f "$BASE_FILE" ]; then
  BASE="$(tr -d ' \r\n' < "$BASE_FILE")"
else
  BASE="$DEFAULT_BASE"
  echo "$BASE" > "$BASE_FILE"
fi
[ -z "$BASE" ] && BASE="$DEFAULT_BASE"

if [ "$BASE" = "$LATEST" ]; then
  echo "✅ 没有更新：上游仍是 ${LATEST:0:7}，什么都不用做。"
  exit 0
fi

echo "⬆ 上游有更新：${BASE:0:7} → ${LATEST:0:7}"

# ── 3. 取这次改了哪些文件 ─────────────────────────────────────
CMP="/tmp/float-upstream-cmp.json"
if ! curl -sSLf "https://api.github.com/repos/${UPSTREAM}/compare/${BASE}...${LATEST}" -o "$CMP"; then
  echo "✗ 取改动清单失败（可能提交数太多，GitHub 只给前 300 个文件）"
  echo "  改用整仓对比会更稳妥，告诉我，我换方案。"
  exit 1
fi

echo "  共 $(jq -r '.total_commits // 0' "$CMP") 个提交"
jq -r '.files[]? | [.status, (.previous_filename // "-"), .filename] | join("\u0001")' "$CMP" > /tmp/float-changed.tsv
echo "  涉及 $(wc -l < /tmp/float-changed.tsv | tr -d ' ') 个文件"

echo
echo "──── 改动分布 ────"
awk -F'\001' '{split($3,a,"/"); print a[1]}' /tmp/float-changed.tsv \
  | sort | uniq -c | sort -rn | while read -r c d; do printf "  %-4s %s\n" "$c" "$d"; done

# ── 4. 要不要重打 APK ─────────────────────────────────────────
echo
if awk -F'\001' '$3 ~ /^android-shell\//' /tmp/float-changed.tsv | grep -q .; then
  echo "⚠ 动了 android-shell/ → 这次要重打 APK"
else
  echo "✓ 没动 android-shell/ → 纯网页更新，推上去 Netlify 自动重建，APK 不用动"
fi

# ── 5. 撞到本地修复先提醒 ─────────────────────────────────────
HIT=""
while IFS=$'\001' read -r status prev path; do
  for p in $PROTECTED; do
    [ "$path" = "$p" ] && HIT="${HIT}    ${path}"$'\n'
  done
done < /tmp/float-changed.tsv
if [ -n "$HIT" ]; then
  echo
  echo "⚠ 上游碰到我本地修过的文件，应用前请人工确认："
  printf "%s" "$HIT"
fi

echo
echo "──── 明细 ────"
while IFS=$'\001' read -r status prev path; do
  case "$status" in
    added)   echo "  + $path" ;;
    removed) echo "  - $path" ;;
    renamed) echo "  ~ $path  (原 $prev)" ;;
    *)       echo "  M $path" ;;
  esac
done < /tmp/float-changed.tsv

if [ "$APPLY" -eq 0 ]; then
  echo
  echo "以上只是预览，没改任何文件。确认后跑：./update-upstream.sh --apply"
  exit 0
fi

# ── 6. 应用：只动这次变了的文件，逐个取上游原文件 ─────────────
echo
echo "开始应用…"
FAILED=0
while IFS=$'\001' read -r status prev path; do
  case "$status" in
    removed)
      [ -f "$path" ] && rm -f "$path" && echo "  - $path"
      ;;
    renamed)
      [ -n "$prev" ] && [ -f "$prev" ] && rm -f "$prev"
      mkdir -p "$(dirname "$path")"
      curl -sSLf "https://raw.githubusercontent.com/${UPSTREAM}/${LATEST}/${path}" -o "$path" || FAILED=1
      echo "  ~ $path"
      ;;
    *)
      mkdir -p "$(dirname "$path")"
      if curl -sSLf "https://raw.githubusercontent.com/${UPSTREAM}/${LATEST}/${path}" -o "$path"; then
        echo "  M $path"
      else
        echo "  ✗ 下载失败 $path"; FAILED=1
      fi
      ;;
  esac
done < /tmp/float-changed.tsv

if [ "$FAILED" -ne 0 ]; then
  echo
  echo "✗ 有文件没下全，先别提交；重跑 --apply 会补齐。"
  exit 1
fi

# ── 7. 记基线、提交、推送 ────────────────────────────────────
echo "$LATEST" > "$BASE_FILE"
git add -A
git commit -m "chore: 合并上游 ${UPSTREAM} ${BASE:0:7} → ${LATEST:0:7}"

# 远端可能已经有别人（比如在电脑/网页上）提交过东西，直接 push 会被拒。
# 先把远端拉到本地再推，避免每次都要手动处理。
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if ! git push 2>/dev/null; then
  echo "  远端有新提交，先拉下来再推…"
  if git pull --rebase --autostash origin "$BRANCH"; then
    git push
  else
    echo "✗ 自动对齐失败，有冲突需要手动处理：git pull --rebase origin $BRANCH"
    exit 1
  fi
fi
echo
echo "✅ 完成并已推送。Netlify 一两分钟内自动重建。"
