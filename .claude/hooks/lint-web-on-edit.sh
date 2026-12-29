#!/usr/bin/env bash
# Claude Code PostToolUse hook: AI가 apps/web/src 파일을 고칠 때마다 그 파일만 eslint로 검사한다.
# 경고가 있으면 exit 2로 결과를 Claude에게 돌려줘 바로 고치게 한다. (편집 자체는 막지 않음)
set -uo pipefail

ROOT="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}"
WEB="$ROOT/apps/web"

FILE=$(node -e '
  let s = "";
  process.stdin.on("data", (c) => (s += c)).on("end", () => {
    try { process.stdout.write(JSON.parse(s).tool_input?.file_path ?? ""); } catch {}
  });
')

case "$FILE" in
  "$WEB"/src/*.ts | "$WEB"/src/*.tsx) ;;
  *) exit 0 ;;
esac
[ -f "$FILE" ] || exit 0
[ -x "$WEB/node_modules/.bin/eslint" ] || exit 0

# 에디터용 설정(모든 규칙, warning)으로 검사한다. CI 차단 규칙은 lint:strict가 맡는다.
OUTPUT=$(cd "$WEB" && node_modules/.bin/eslint --max-warnings=0 "$FILE" 2>&1)
if [ $? -ne 0 ]; then
  {
    echo "eslint가 방금 수정한 파일에서 문제를 찾았어요. 이번 작업과 관련된 항목은 바로 고쳐 주세요."
    echo "(import 순서 등 자동 수정 가능한 항목은 apps/web에서 'npx eslint --fix <파일>'로 고칠 수 있어요)"
    echo "$OUTPUT"
  } >&2
  exit 2
fi
exit 0
