#!/usr/bin/env python3
"""บอก Google ว่ารูปไหนคือรูปของหน้า (รูปย่อในผลค้นหา) — WebPage + primaryImageOfPage จาก og:image
Google ไม่ได้ใช้ og:image เป็นรูปย่อตรง ๆ แต่อ่าน primaryImageOfPage ใน JSON-LD ประกอบ
ใช้: python3 tools/page-image-ld.py <ไฟล์ html ...>  (build.sh เรียกทุกหน้า) · รันซ้ำได้ (แทนบล็อก id="tp-page-ld")
ข้ามหน้าที่มี primaryImageOfPage อยู่แล้ว (หน้าแรก) และหน้าที่ไม่มี og:image/canonical · เช็ก: --selftest
เพิ่ม (sitelinks · ผู้ใช้ 3 ธ.ค. 2026): หน้าแรกของเว็บ = WebSite (ชื่อเว็บบนผลค้นหา) · หน้าอื่นที่ยังไม่มี BreadcrumbList = หน้าแรก › หน้านี้
"""
import json, re, sys
from urllib.parse import urlsplit

# ชื่อเว็บต่อโดเมน (Google ใช้แสดงชื่อเว็บเหนือผลค้นหา) — tanplanet.work / projects มี WebSite ในหน้าเองแล้ว
SITE = {
    "myfolio.tanplanet.work": ("Natpakan Sirirat", ["ณัฐปคัลภ์ ศิริรัตน์", "myfolio"]),
    "blog.tanplanet.work": ("Natpakan Sirirat Blog", ["บล็อก ณัฐปคัลภ์", "บล็อกแทน"]),
}
HOME = {"": "หน้าแรก", "/en": "Home"}

BLOCK = re.compile(r'<script type="application/ld\+json" id="tp-page-ld">.*?</script>', re.S)


def meta(s, prop):
    m = re.search(rf'<meta[^>]*(?:property|name)="{prop}"[^>]*content="([^"]*)"', s) or \
        re.search(rf'<meta[^>]*content="([^"]*)"[^>]*(?:property|name)="{prop}"', s)
    return m.group(1) if m else None


def build(s):
    s = BLOCK.sub("", s)
    has_img = "primaryImageOfPage" in s          # หน้าแรก myfolio มีของตัวเองแล้ว
    img, url = meta(s, "og:image"), re.search(r'<link rel="canonical" href="([^"]+)"', s)
    if not url or not (img or has_img):
        return s
    w, h = meta(s, "og:image:width"), meta(s, "og:image:height")
    io = {"@type": "ImageObject", "url": img, **({"width": int(w), "height": int(h)} if w and h else {})}
    title = re.search(r"<title>([^<]*)</title>", s)
    ld = {"@context": "https://schema.org", "@type": "WebPage", "url": url.group(1), "primaryImageOfPage": io, "image": img,
          **({"name": title.group(1)} if title else {})}
    u = urlsplit(url.group(1)); path = u.path.rstrip("/"); host = u.netloc
    en = path == "/en" or path.startswith("/en/")
    nodes = [] if has_img else [ld]
    # ต้นฉบับบล็อกอยู่ใน myfolio (/blog…) — split-blog ย้ายไป blog.tanplanet.work ตอน build · หน้าบล็อกไม่ใส่ breadcrumb (บทความมีของตัวเอง)
    blog = re.fullmatch(r"(/en)?/blog(?:-category/.*|/.*)?", path)
    if blog:
        if path in ("/blog", "/en/blog") and '"WebSite"' not in s:
            name, alt = SITE["blog.tanplanet.work"]
            nodes.append({"@context": "https://schema.org", "@type": "WebSite", "name": name, "alternateName": alt, "url": url.group(1), "inLanguage": "en" if en else "th"})
    elif path in HOME and host in SITE and '"WebSite"' not in s:
        name, alt = SITE[host]
        nodes.append({"@context": "https://schema.org", "@type": "WebSite", "name": name, "alternateName": alt, "url": url.group(1), "inLanguage": "en" if en else "th"})
    elif path not in HOME and "BreadcrumbList" not in s and title:
        # ponytail: myfolio/blog ตั้ง trailingSlash:false (/en/ → 308 /en) · projects ตรงข้าม (/en → /en/)
        home = f"https://{host}/en{'/' if host.startswith('projects.') else ''}" if en else f"https://{host}/"
        nodes.append({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": HOME["/en" if en else ""], "item": home},
            {"@type": "ListItem", "position": 2, "name": re.split(r" [·—|] ", title.group(1))[0].strip(), "item": url.group(1)}]})
    tag = f'<script type="application/ld+json" id="tp-page-ld">{json.dumps(nodes if len(nodes) != 1 else nodes[0], ensure_ascii=False)}</script>'
    if not nodes:
        return s
    return s.replace("</head>", tag + "</head>", 1)


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        p = '<head><title>A</title><link rel="canonical" href="https://x/a"><meta property="og:image" content="https://x/i.jpg"><meta content="1200" property="og:image:width"/><meta content="630" property="og:image:height"/></head>'
        o = build(p)
        assert '"primaryImageOfPage": {"@type": "ImageObject", "url": "https://x/i.jpg", "width": 1200, "height": 630}' in o, o
        assert build(o) == o and build('<head>"primaryImageOfPage"</head>') == '<head>"primaryImageOfPage"</head>'
        o = build('<head>"primaryImageOfPage"<link rel="canonical" href="https://myfolio.tanplanet.work/"></head>'); assert '"WebSite"' in o and o.count("primaryImageOfPage") == 1, o
        assert build("<head></head>") == "<head></head>"
        h = '<head><title>เกี่ยวกับ — X</title><link rel="canonical" href="https://myfolio.tanplanet.work/en/about"><meta property="og:image" content="https://x/i.jpg"></head>'
        o = build(h); assert '"BreadcrumbList"' in o and '"item": "https://myfolio.tanplanet.work/en"' in o and '"name": "เกี่ยวกับ"' in o and build(o) == o, o
        o = build(h.replace("/en/about", "/")); assert '"WebSite"' in o and '"Natpakan Sirirat"' in o and "BreadcrumbList" not in o, o
        o = build(h.replace("/en/about", "/blog")); assert '"Natpakan Sirirat Blog"' in o, o
        assert "BreadcrumbList" not in build(h.replace("/en/about", "/blog-category/travel"))
        print("selftest ok"); sys.exit()
    for f in sys.argv[1:]:
        s = open(f, encoding="utf8").read()
        s2 = build(s)
        if s2 != s:
            open(f, "w", encoding="utf8").write(s2); print(f"{f}: รูปประจำหน้า")
