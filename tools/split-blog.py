#!/usr/bin/env python3
"""แยกบล็อกออกจาก myfolio ตอน Vercel build — ต้นฉบับ (tanplanet-sites/myfolio) และตัวสร้างทุกตัวไม่ต้องแก้

  python3 split-blog.py myfolio <myfolio>          แก้ในที่ (โปรเจกต์ Vercel myfolio)
      · ลิงก์ภายใน ./x.html → /x  (เดิม clean-links: cleanUrls เด้ง .html ทุกลิงก์ Google เห็น "Referring page: None")
      · ลิงก์/URL ไปหน้าบล็อก → https://blog.tanplanet.work/...  · sitemap ตัดหน้าบล็อกออก (ไปอยู่ sitemap ของ blog)
  python3 split-blog.py blog <myfolio> <out>       สร้างเว็บ blog.tanplanet.work (โปรเจกต์ Vercel tanplanet-blog)
      · เฉพาะหน้า HTML ของบล็อก วางที่ path ใหม่ · รูป/CSS/JS ชี้ไป myfolio (ไม่ก๊อป 75 MB ซ้ำ — ประหยัด Deployment Storage)

URL ใหม่: /blog → /  · /blog/<slug> → /<slug>  · /blog-category/<c> → /category/<c>  (ภาษาอังกฤษนำหน้า /en เหมือนเดิม)
ทำไมไม่แก้ต้นฉบับ: blog-publish.py / gen-*.py ค้นการ์ดด้วยรูป "blog/<slug>.html" — แก้ต้นฉบับแล้วตัวสร้างพัง
เช็ก: --selftest
"""
import os, posixpath, re, shutil, sys

MF, BLOG = "https://myfolio.tanplanet.work", "https://blog.tanplanet.work"
SLUG = r"[A-Za-z0-9][A-Za-z0-9-]*"


def blog_path(p):
    """path หน้าบน myfolio (ไม่มี .html) → path บน blog · ไม่ใช่หน้าบล็อก = None (รูปใน /blog/img/... ไม่นับ)"""
    m = re.fullmatch(rf"(/en)?/blog(?:/({SLUG})|-category/({SLUG}))?/?", p)
    if not m:
        return None
    en, slug, cat = m.group(1) or "", m.group(2), m.group(3)
    return en + ("/" + slug if slug else "/category/" + cat if cat else "") or "/"


def page_of(target):
    """path ไฟล์จริง (blog/x.html) → path หน้า (/blog/x) · index → โฟลเดอร์"""
    p = "/" + target[:-5]
    return (p[:-6] or "/") if p.endswith("/index") else p


ABS = re.compile(re.escape(MF) + r"(/[^\"'<>\s?#)]*)?")


def fix_abs(s):
    """URL เต็มของหน้าบล็อกบน myfolio → blog (canonical · hreflang · og:url · JSON-LD · การ์ด)
    · ตัด / ท้าย (ยกเว้นหน้าแรก) — myfolio/blog ตั้ง trailingSlash:false: /en/ โดน 308 → GSC "Page with redirect" (10 ธ.ค. 2026)"""
    def sub(m):
        p = (m.group(1) or "/").rstrip("/") or "/"
        b = blog_path(p)
        return BLOG + b if b is not None else MF + (p if p != "/" else (m.group(1) or ""))
    return ABS.sub(sub, s)


ATTR = re.compile(r'(href|src|poster)="(?!https?:|//|mailto:|tel:|#|data:|javascript:)([^"#?]*)([#?][^"]*)?"')


def fix_rel(s, root, rel, mode):
    """href/src แบบสัมพัทธ์ในไฟล์ rel (path เดิมบน myfolio) → ค่าใหม่ตามโหมด"""
    def sub(m):
        attr, url, tail = m.group(1), m.group(2), m.group(3) or ""
        if not url:
            return m.group(0)
        target = posixpath.normpath(url[1:] if url.startswith("/") else posixpath.join(posixpath.dirname(rel), url))
        if target.startswith(".."):
            return m.group(0)
        if target == ".":
            target = ""
        is_file = os.path.isfile(os.path.join(root, target))
        if target.endswith(".html") and is_file:
            page = page_of(target)
        elif not is_file and os.path.isfile(os.path.join(root, target, "index.html")):
            page = page_of(posixpath.join(target, "index.html") if target else "index.html")
        elif not is_file and os.path.isfile(os.path.join(root, target + ".html")):
            page = "/" + target                                   # ลิงก์แบบไม่มี .html อยู่แล้ว (../blog)
        else:
            page = None                                           # รูป/CSS/JS หรือไม่มีไฟล์
        b = blog_path(page) if page else None
        if mode == "myfolio":
            if b is not None:
                new = BLOG + b
            elif page:
                new = page
            else:
                return m.group(0)                                 # asset บน myfolio เดิม ไม่แตะ
        else:
            if b is not None:
                new = b
            else:                                                 # หน้าอื่น/asset/ไม่มีไฟล์ = ของ myfolio (asset มี CORS ให้ font/css แล้ว)
                new = MF + (page or "/" + target)
        return f'{attr}="{new}{tail}"'
    return ATTR.sub(sub, s)


URL_BLOCK = re.compile(r"\s*<url>.*?</url>", re.S)


def split_sitemap(xml, keep_blog):
    def sub(m):
        is_blog = ("<loc>" + BLOG) in m.group(0)
        return m.group(0) if is_blog == keep_blog else ""
    return URL_BLOCK.sub(sub, xml)


def blog_pages(root):
    """[(path ไฟล์เดิม, path ไฟล์ใหม่)] ของหน้าบล็อกทั้งหมด"""
    out = []
    for dp, _, fs in os.walk(root):
        for f in fs:
            if not f.endswith(".html"):
                continue
            rel = os.path.relpath(os.path.join(dp, f), root).replace(os.sep, "/")
            b = blog_path(page_of(rel))
            if b is not None:
                out.append((rel, ("index" if b == "/" else b.lstrip("/") + ("/index" if b == "/en" else "")) + ".html"))
    return out


def run_myfolio(root):
    n = 0
    for dp, _, fs in os.walk(root):
        if "/." in dp or "node_modules" in dp:
            continue
        for f in fs:
            if not f.endswith((".html", ".xml", ".txt")):
                continue
            full = os.path.join(dp, f)
            rel = os.path.relpath(full, root).replace(os.sep, "/")
            s = open(full, encoding="utf8").read()
            s2 = fix_abs(fix_rel(s, root, rel, "myfolio") if f.endswith(".html") else s)
            if rel == "sitemap.xml":
                s2 = split_sitemap(s2, keep_blog=False)
            if s2 != s:
                open(full, "w", encoding="utf8").write(s2); n += 1
    print(f"split-blog myfolio: แก้ {n} ไฟล์")


LLMS = """# Natpakan Sirirat Blog — บล็อกของ ณัฐปคัลภ์ ศิริรัตน์ (แทน)

> บทความของ Product Designer ชาวไทย เรื่องการทำงานออกแบบ UX/UI, AI, ความคิดระหว่างทาง และบันทึกการเดินทาง · มีฉบับภาษาอังกฤษที่ /en

## บทความ
"""
LLMS_TAIL = f"""

## เว็บที่เกี่ยวข้อง
- [พอร์ตโฟลิโอ / เกี่ยวกับ / ติดต่อ]({MF}/)
- [ผลงาน case study](https://projects.tanplanet.work/)
"""
ROBOTS = "User-agent: *\nAllow: /\n\nSitemap: " + BLOG + "/sitemap.xml\n"


def run_blog(root, out):
    shutil.rmtree(out, ignore_errors=True)
    pages = blog_pages(root)
    for src, dst in pages:
        s = open(os.path.join(root, src), encoding="utf8").read()
        s = fix_abs(fix_rel(s, root, src, "blog"))
        s = s.replace("<head>", f'<head><link rel="preconnect" href="{MF}">', 1)
        os.makedirs(os.path.dirname(os.path.join(out, dst)) or out, exist_ok=True)
        open(os.path.join(out, dst), "w", encoding="utf8").write(s)
    nf = open(os.path.join(root, "404.html"), encoding="utf8").read()      # 404 ของ myfolio ใช้ URL เต็มอยู่แล้ว
    open(os.path.join(out, "404.html"), "w", encoding="utf8").write(fix_abs(fix_rel(nf, root, "404.html", "blog")))
    sm = fix_abs(open(os.path.join(root, "sitemap.xml"), encoding="utf8").read())
    open(os.path.join(out, "sitemap.xml"), "w", encoding="utf8").write(split_sitemap(sm, keep_blog=True))
    open(os.path.join(out, "robots.txt"), "w").write(ROBOTS)
    # llms.txt ของบล็อก (ตรวจคุณภาพ GEO) — ดึงรายการบทความจาก llms.txt ของ myfolio (URL แปลงเป็น blog แล้ว)
    src = open(os.path.join(root, "llms.txt"), encoding="utf8").read() if os.path.isfile(os.path.join(root, "llms.txt")) else ""
    items = [fix_abs(l) for l in src.splitlines() if l.startswith("- [") and (MF + "/blog") in l]
    open(os.path.join(out, "llms.txt"), "w", encoding="utf8").write(LLMS + "\n".join(items) + LLMS_TAIL)
    for f in ("favicon.png", "apple-touch-icon.png"):
        shutil.copy(os.path.join(root, f), out)
    print(f"split-blog blog: {len(pages)} หน้า → {out}")


def selftest():
    import tempfile
    assert blog_path("/blog") == "/" and blog_path("/en/blog") == "/en" and blog_path("/blog/") == "/"
    assert blog_path("/blog/a-b") == "/a-b" and blog_path("/en/blog/a") == "/en/a"
    assert blog_path("/blog-category/travel") == "/category/travel" and blog_path("/en/blog-category/x") == "/en/category/x"
    assert blog_path("/blog/img/x") is None and blog_path("/about") is None and blog_path("/") is None
    assert fix_abs(f'"{MF}/blog/a" "{MF}/blog/covers/a.webp" "{MF}/about" "{MF}/en/blog"') == \
        f'"{BLOG}/a" "{MF}/blog/covers/a.webp" "{MF}/about" "{BLOG}/en"'
    assert fix_abs(f'"{MF}/en/" "{MF}/" "{MF}" "{MF}/en/about/" "{MF}/en/blog/"') == f'"{MF}/en" "{MF}/" "{MF}" "{MF}/en/about" "{BLOG}/en"'
    d = tempfile.mkdtemp()
    for p in ["index.html", "about.html", "blog.html", "en/index.html", "en/blog.html", "blog/a.html", "blog/article.css",
              "blog-category/notion.html", "404.html", "favicon.png", "apple-touch-icon.png"]:
        os.makedirs(os.path.dirname(os.path.join(d, p)) or d, exist_ok=True)
        open(os.path.join(d, p), "w").write("<html><head></head></html>")
    art = ('<a href="../index.html"><a href="../blog.html#x"><a href="../blog-category/notion.html"><a href="./gone.html">'
           '<link href="./article.css?v=2"><video poster="./article.css"><a href="../en/index.html"><a href="../blog"><a href="../about.html">'
           f'<link rel="canonical" href="{MF}/blog/a">')
    open(os.path.join(d, "blog/a.html"), "w").write(art)
    open(os.path.join(d, "index.html"), "w").write('<a href="./blog/a.html"><a href="./about.html"><img src="./blog/img/x.webp">')
    open(os.path.join(d, "sitemap.xml"), "w").write(f"<urlset>\n  <url><loc>{MF}/</loc></url>\n  <url><loc>{MF}/blog/a</loc></url>\n</urlset>")
    out = os.path.join(d, ".out")
    run_blog(d, out)
    got = open(os.path.join(out, "a.html")).read()
    assert got.endswith(
        f'<a href="{MF}/"><a href="/#x"><a href="/category/notion"><a href="{MF}/blog/gone.html">'
        f'<link href="{MF}/blog/article.css?v=2"><video poster="{MF}/blog/article.css"><a href="{MF}/en"><a href="/"><a href="{MF}/about">'
        f'<link rel="canonical" href="{BLOG}/a">'), got
    assert sorted(os.listdir(out)) == ["404.html", "a.html", "apple-touch-icon.png", "category", "en", "favicon.png", "index.html", "llms.txt", "robots.txt", "sitemap.xml"], os.listdir(out)
    assert os.path.isfile(os.path.join(out, "en/index.html"))
    assert f"<loc>{BLOG}/a</loc>" in open(os.path.join(out, "sitemap.xml")).read() and MF not in open(os.path.join(out, "sitemap.xml")).read()
    run_myfolio(d)
    assert open(os.path.join(d, "index.html")).read() == f'<a href="{BLOG}/a"><a href="/about"><img src="./blog/img/x.webp">'
    sm = open(os.path.join(d, "sitemap.xml")).read()
    assert f"{MF}/</loc>" in sm and "/a</loc>" not in sm, sm
    print("selftest ok")


if __name__ == "__main__":
    a = sys.argv[1:]
    if a == ["--selftest"]:
        selftest()
    elif a[:1] == ["myfolio"]:
        run_myfolio(a[1])
    elif a[:1] == ["blog"]:
        run_blog(a[1], a[2])
    else:
        sys.exit(__doc__)
