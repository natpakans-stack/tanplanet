#!/bin/bash
# ตรวจหลัง deploy: ทุก URL ใน sitemap ของ 3 เว็บต้องตอบ 200 (ไม่ redirect) และ canonical = ตัวเอง
# กันซ้ำเหตุ GSC "Page with redirect" / "Google chose different canonical" (10 ธ.ค. 2026: /en/ → 308 /en)
# ใช้: tools/check-sitemaps.sh   · ออก 1 ถ้าเจอปัญหา
bad=0
for host in myfolio projects blog; do
  for u in $(curl -sL "https://$host.tanplanet.work/sitemap.xml" | grep -o '<loc>[^<]*' | sed 's/<loc>//'); do
    read -r code body < <(curl -s -o /tmp/.cs.$$ -w '%{http_code}' "$u"; echo)
    if [ "$code" != 200 ]; then echo "✗ $code $u"; bad=1; continue; fi
    can=$(grep -oiE '<link[^>]+rel="canonical"[^>]*>' /tmp/.cs.$$ | grep -oE 'href="[^"]*"' | head -1 | sed 's/href="//;s/"$//')
    [ "$can" != "$u" ] && { echo "✗ canonical $u → $can"; bad=1; }
  done
done
rm -f /tmp/.cs.$$
[ $bad = 0 ] && echo "✓ sitemap ทุกเว็บ: 200 + canonical ตรง"
exit $bad
