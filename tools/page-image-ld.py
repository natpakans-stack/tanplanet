#!/usr/bin/env python3
"""บอก Google ว่ารูปไหนคือรูปของหน้า (รูปย่อในผลค้นหา) — WebPage + primaryImageOfPage จาก og:image
Google ไม่ได้ใช้ og:image เป็นรูปย่อตรง ๆ แต่อ่าน primaryImageOfPage ใน JSON-LD ประกอบ
ใช้: python3 tools/page-image-ld.py <ไฟล์ html ...>  (build.sh เรียกทุกหน้า) · รันซ้ำได้ (แทนบล็อก id="tp-page-ld")
ข้ามหน้าที่มี primaryImageOfPage อยู่แล้ว (หน้าแรก) และหน้าที่ไม่มี og:image/canonical · เช็ก: --selftest
"""
import json, re, sys

BLOCK = re.compile(r'<script type="application/ld\+json" id="tp-page-ld">.*?</script>', re.S)


def meta(s, prop):
    m = re.search(rf'<meta[^>]*(?:property|name)="{prop}"[^>]*content="([^"]*)"', s) or \
        re.search(rf'<meta[^>]*content="([^"]*)"[^>]*(?:property|name)="{prop}"', s)
    return m.group(1) if m else None


def build(s):
    s = BLOCK.sub("", s)
    if "primaryImageOfPage" in s:
        return s
    img, url = meta(s, "og:image"), re.search(r'<link rel="canonical" href="([^"]+)"', s)
    if not img or not url:
        return s
    w, h = meta(s, "og:image:width"), meta(s, "og:image:height")
    io = {"@type": "ImageObject", "url": img, **({"width": int(w), "height": int(h)} if w and h else {})}
    title = re.search(r"<title>([^<]*)</title>", s)
    ld = {"@context": "https://schema.org", "@type": "WebPage", "url": url.group(1), "primaryImageOfPage": io, "image": img,
          **({"name": title.group(1)} if title else {})}
    tag = f'<script type="application/ld+json" id="tp-page-ld">{json.dumps(ld, ensure_ascii=False)}</script>'
    return s.replace("</head>", tag + "</head>", 1)


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        p = '<head><title>A</title><link rel="canonical" href="https://x/a"><meta property="og:image" content="https://x/i.jpg"><meta content="1200" property="og:image:width"/><meta content="630" property="og:image:height"/></head>'
        o = build(p)
        assert '"primaryImageOfPage": {"@type": "ImageObject", "url": "https://x/i.jpg", "width": 1200, "height": 630}' in o, o
        assert build(o) == o and build('<head>"primaryImageOfPage"</head>') == '<head>"primaryImageOfPage"</head>'
        assert build("<head></head>") == "<head></head>"
        print("selftest ok"); sys.exit()
    for f in sys.argv[1:]:
        s = open(f, encoding="utf8").read()
        s2 = build(s)
        if s2 != s:
            open(f, "w", encoding="utf8").write(s2); print(f"{f}: รูปประจำหน้า")
