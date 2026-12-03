#!/usr/bin/env python3
"""ลิงก์ภายใน myfolio: ./blog/x.html → /blog/x (URL จริงที่ canonical ใช้) — รันตอน Vercel build เท่านั้น
เหตุผล: Vercel cleanUrls เด้ง .html → ไม่มี .html (308) ทุกลิงก์ภายในเลยชี้หน้าที่เด้ง Google เห็น "Referring page: None"
         (บทความฮ่องกง 3 ธ.ค. 2026) และเสียรอบไล่อ่านเว็บไปกับการเด้ง
ทำไมไม่แก้ในไฟล์ต้นฉบับ: blog-publish.py / gen-*.py ค้นการ์ดด้วยรูป "blog/<slug>.html" — แก้ต้นฉบับแล้วตัวสร้างพัง
ใช้: (ใน tanplanet-sites/myfolio) python3 ../../tools/clean-links.py [โฟลเดอร์=.]   · เช็ก: --selftest
"""
import os, posixpath, re, sys

HREF = re.compile(r'href="(?!https?:|//|mailto:|tel:|#|/)([^"#?]*?\.html)([#?][^"]*)?"')


def clean(root, rel_file, href):
    """href แบบสัมพัทธ์ของไฟล์ rel_file → path จริงแบบไม่มี .html (None = ไฟล์ปลายทางไม่มี ไม่แตะ)"""
    target = posixpath.normpath(posixpath.join(posixpath.dirname(rel_file), href))
    if target.startswith("..") or not os.path.isfile(os.path.join(root, target)):
        return None
    path = "/" + target[:-5]                                   # ตัด .html
    if path.endswith("/index"):
        path = path[:-6] or "/"                                 # /index → /  · /en/index → /en
    return path


def run(root):
    n = files = 0
    for dp, _, fs in os.walk(root):
        for f in fs:
            if not f.endswith(".html"):
                continue
            full = os.path.join(dp, f)
            rel = os.path.relpath(full, root).replace(os.sep, "/")
            s = open(full, encoding="utf8").read()

            def sub(m):
                nonlocal n
                p = clean(root, rel, m.group(1))
                if p is None:
                    return m.group(0)
                n += 1
                return f'href="{p}{m.group(2) or ""}"'
            s2 = HREF.sub(sub, s)
            if s2 != s:
                open(full, "w", encoding="utf8").write(s2)
                files += 1
    print(f"clean-links: {n} ลิงก์ใน {files} ไฟล์")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        import tempfile
        d = tempfile.mkdtemp()
        for p in ["index.html", "blog.html", "en/index.html", "blog/a.html", "blog-category/notion.html"]:
            os.makedirs(os.path.dirname(os.path.join(d, p)) or d, exist_ok=True)
            open(os.path.join(d, p), "w").write("")
        open(os.path.join(d, "blog/a.html"), "w").write('<a href="../index.html"><a href="../blog.html#x"><a href="../blog-category/notion.html"><a href="./gone.html"><a href="https://x.com/a.html"><a href="../en/index.html">')
        run(d)
        out = open(os.path.join(d, "blog/a.html")).read()
        assert out == '<a href="/"><a href="/blog#x"><a href="/blog-category/notion"><a href="./gone.html"><a href="https://x.com/a.html"><a href="/en">', out
        print("selftest ok"); sys.exit()
    run(sys.argv[1] if len(sys.argv) > 1 else ".")
