#!/usr/bin/env bash
# Usage: scripts/check-urls.sh https://<deployment-url>
set -euo pipefail
BASE="${1:?usage: scripts/check-urls.sh https://<deployment-url>}"
fail=0

check() {
  local code
  code=$(curl -s -o /dev/null -L -w '%{http_code}' "$BASE$1")
  if [ "$code" = "200" ]; then echo "ok   $code $1"; else echo "FAIL $code $1"; fail=1; fi
}

for p in / \
  /work/auto-qa /work/auto-qa.html \
  /work/employee-experience /work/employee-experience.html \
  /work/wiseway /work/wiseway.html \
  /build-lab /build-lab.html \
  /build-lab/calora /build-lab/calora.html /build-lab/pca /build-lab/pca.html /build-lab/spendsmart /build-lab/spendsmart.html \
  /contact /contact.html \
  /assets/Purnet_resume.pdf; do
  check "$p"
done

if curl -sI "$BASE/assets/Purnet_resume.pdf" | tr -d '\r' | grep -qi '^content-disposition:.*attachment'; then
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
