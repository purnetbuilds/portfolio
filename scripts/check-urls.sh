#!/usr/bin/env bash
# Usage: scripts/check-urls.sh https://<deployment-url>
set -euo pipefail
BASE="${1:?usage: scripts/check-urls.sh https://<deployment-url>}"
BASE="${BASE%/}"
fail=0

check() {
  local code
  code=$(curl -s -o /dev/null -L -w '%{http_code}' "$BASE$1")
  if [ "$code" = "200" ]; then echo "ok   $code $1"; else echo "FAIL $code $1"; fail=1; fi
}

# A legacy .html link must redirect and end at a 200 on the clean URL (a trailing slash is accepted).
check_redirect() {
  local out code final
  out=$(curl -s -o /dev/null -L -w '%{http_code} %{url_effective}' "$BASE$1")
  code="${out%% *}"
  final="${out#* }"
  final="${final%%#*}"
  final="${final%/}"
  if [ "$code" = "200" ] && [ "$final" = "$BASE$2" ]; then
    echo "ok   $code $1 -> ${2:-/}"
  else
    echo "FAIL $code $1 -> ${final#"$BASE"} (want ${2:-/})"; fail=1
  fi
}

for p in / \
  /work/auto-qa /work/auto-qa/ \
  /work/employee-experience /work/employee-experience/ \
  /work/wiseway /work/wiseway/ \
  /work/hospital-booking /work/hospital-booking/ \
  /build-lab/calora /build-lab/calora.html /build-lab/pca /build-lab/pca.html /build-lab/spendsmart /build-lab/spendsmart.html \
  /contact /about \
  /assets/Purnet_UX_resume.pdf; do
  check "$p"
done

for slug in auto-qa employee-experience wiseway; do
  check_redirect "/work/$slug.html" "/work/$slug"
done

check_redirect /contact.html /contact
# Destination is /#builds (the fragment is client-side); the final page is the homepage.
check_redirect /build-lab ""
check_redirect /build-lab.html ""

if curl -sI "$BASE/assets/Purnet_UX_resume.pdf" | tr -d '\r' | grep -qi '^content-disposition:.*attachment'; then
  echo "ok   CV Content-Disposition: attachment"
else
  echo "FAIL CV Content-Disposition missing"; fail=1
fi
if curl -sI "$BASE/" | tr -d '\r' | grep -qi '^content-security-policy:'; then
  echo "ok   CSP header present"
else
  echo "FAIL CSP header missing"; fail=1
fi
exit $fail
