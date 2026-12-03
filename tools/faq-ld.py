#!/usr/bin/env python3
"""ใส่ FAQPage (JSON-LD) ให้หน้าที่มีหัวข้อ h2/h3 เป็นคำถาม — คำตอบ = ย่อหน้าถัดจากหัวข้อ (AEO: ให้ Google/AI หยิบคำถาม–คำตอบไปตอบตรง ๆ)
ใช้: python3 tools/faq-ld.py <ไฟล์ html ...>   (build.sh เรียกทุกหน้า · blog-publish.py เรียกหน้าบทความใหม่)
รันซ้ำได้ — แทนบล็อกเดิม (id="tp-faq-ld") · ไม่มีหัวข้อคำถาม = ลบบล็อกเดิมออก
ponytail: เกณฑ์เดียวกับตัวตรวจใน tanplanet-cms (lib/audit.ts: หัวข้อ h2/h3 ลงท้าย ? ที่ไม่ใช่ลิงก์ · ไม่นับหน้ารวม)
"""
import html, json, re, sys

LISTING = re.compile(r"^(\./)?(en/)?index\.html$|myfolio/(en/)?(index|blog)\.html$|/blog-category/")  # หน้ารวม (หน้าแรก · บล็อก · หมวด) — หน้าเคสใน projects ก็ชื่อ index.html แต่อยู่ในโฟลเดอร์
HEAD = re.compile(r"<h([23])[^>]*>(.*?)</h\1>(.*?)(?=<h[1-3][\s>]|<section class=\"ap-author\"|</article>|$)", re.S)
BLOCK = re.compile(r'<script type="application/ld\+json" id="tp-faq-ld">.*?</script>', re.S)


def strip(s):
    s = re.sub(r"<script.*?</script>|<style.*?</style>", " ", s, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def faq(page):
    body = page[page.find("<body"):]
    out = []
    for m in HEAD.finditer(body):
        if "<a " in m.group(2):
            continue
        q = strip(m.group(2))
        if not re.search(r"[?？]\s*$", q):
            continue
        q = re.sub(r"^\d+\.\s*", "", q)                      # "4. ไพ่ใบไหนจะออก?" → ตัดเลขข้อ
        paras = [strip(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", m.group(3), re.S)]
        a = " ".join(p for p in paras if p) or strip(m.group(3))  # คำตอบไม่ได้อยู่ใน <p> (การ์ด/รายการ) → ใช้ข้อความทั้งช่วง
        if len(a) > 600:
            a = a[:600].rsplit(" ", 1)[0] + "…"
        if a:
            out.append({"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}})
    return out


def apply(path):
    s = open(path, encoding="utf8").read()
    items = [] if LISTING.search(path) else faq(s)
    s2 = BLOCK.sub("", s)
    if items:
        ld = json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": items}, ensure_ascii=False).replace("</", "<\\/")
        s2 = s2.replace("</head>", f'<script type="application/ld+json" id="tp-faq-ld">{ld}</script></head>', 1)
    if s2 != s:
        open(path, "w", encoding="utf8").write(s2)
        return len(items)
    return None


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        p = '<html><head></head><body><h2>1. ทำไมต้อง X?</h2><p>เพราะ <b>ดี</b></p><h2>ปกติ</h2><p>ไม่ใช่</p><h3><a href="#">ลิงก์?</a></h3><p>x</p></body></html>'
        f = faq(p)
        assert [i["name"] for i in f] == ["ทำไมต้อง X?"] and f[0]["acceptedAnswer"]["text"] == "เพราะ ดี", f
        print("selftest ok"); sys.exit()
    for f in sys.argv[1:]:
        n = apply(f)
        if n is not None:
            print(f"{f}: FAQ {n} ข้อ")
