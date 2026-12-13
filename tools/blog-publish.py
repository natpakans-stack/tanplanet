#!/usr/bin/env python3
"""เผยแพร่บทความบล็อกใหม่บน myfolio (ไทย + อังกฤษ) จาก markdown — ใช้ซ้ำทุกบทความ
ใช้: python3 tools/blog-publish.py tools/blog-posts/<slug>.json
spec: { slug, date "YYYY-MM-DD", category "notion", minutes_th, minutes_en,
        th: { md, title, seo_title, desc, excerpt }, en: { ... },
        illus: [ "path/ภาพหัวข้อ1", ... ]   # วางใต้ ## ที่ 1..n ตามลำดับ (ไม่มี = ไม่วาง) }
ทำ: หน้า blog/<slug>.html + en/blog/<slug>.html (โคลนหน้าบทความต้นแบบ) · การ์ดในหน้ารวม/หน้าแรก/หมวด ·
    แถบ "บทความล่าสุด" + ปุ่มก่อนหน้า/ถัดไปของทุกบทความในเครื่อง · sitemap · llms.txt · รูปประกอบ → blog/img/<slug>/
ปกต้องทำก่อนด้วย tools/cover/blog-render.mjs → blog/covers/<slug>.webp + -og.jpg
ponytail: markdown ที่รองรับ = ## · ย่อหน้า · **หนา** · *เอียง* · - รายการ · > อ้างอิง · --- · บรรทัดลงท้าย 2 ช่องว่าง (พอสำหรับบทความแบบนี้)
          · ![alt](url "title") ทั้งย่อหน้า — กฎเดียวกับ enhanceImages ใน tanplanet-cms (1 รูป = figure · มี title = figcaption · 2+ รูปติดกัน = แกลเลอรี)
เช็ก: python3 tools/blog-publish.py --selftest
"""
import html, json, re, shutil, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MF = ROOT / "tanplanet-sites/myfolio"
SITE = "https://myfolio.tanplanet.work"
TEMPLATE = "dream-faculty"  # หน้าบทความต้นแบบที่โคลนโครง
TH_MONTH = "มกราคม กุมภาพันธ์ มีนาคม เมษายน พฤษภาคม มิถุนายน กรกฎาคม สิงหาคม กันยายน ตุลาคม พฤศจิกายน ธันวาคม".split()
EN_MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
EN_MONTH = "January February March April May June July August September October November December".split()
CAT = {"notion": ("ความคิด", "Thoughts"), "review": ("รีวิว", "Review"), "travel": ("ท่องเที่ยว", "Travel"), "interest": ("เรื่องที่สนใจ", "Interests")}
esc = lambda s: html.escape(s, quote=True)
EMBED = re.compile(r'<iframe src="(https://[^"\s]+)" title="([^"]+)"></iframe>')
IMG = re.compile(r'!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)')


def md_images(imgs) -> str:
    """ย่อหน้าที่มีแต่รูป → <figure> (1 รูป) หรือแกลเลอรี 2–3 คอลัมน์ (หลายรูป) · URL เว็บเดียวกัน → /blog/img/… · ใส่ขนาดถ้ามีไฟล์ในเครื่อง"""
    def tag(alt, src):
        src = src[len(SITE):] if src.startswith(SITE + "/") else src
        f = MF / src.split("?")[0].lstrip("/")
        if src.split("?")[0].endswith(".mp4"):  # คลิปในแกลเลอรี = วนเงียบเล่นเอง แบบ live photo
            return f'<video src="{esc(src)}" poster="{esc(re.sub(r"[.]mp4([?].*)?$", ".jpg", src))}" muted loop autoplay playsinline preload="metadata" aria-label="{esc(alt)}"></video>'
        wh = ' width="%d" height="%d"' % Image.open(f).size if src.startswith("/") and f.is_file() else ""
        return f'<img src="{esc(src)}" alt="{esc(alt)}" loading="lazy"{wh} />'
    # ![alt](คลิป.mp4 "คำบรรยาย") = วิดีโอเล่นเอง วนซ้ำ ไม่มีเสียง (ไม่มีปุ่ม ห้ามเปิดเสียง) · โปสเตอร์ = ไฟล์ชื่อเดียวกัน .jpg · กฎเดียวกับ enhanceImages ใน tanplanet-cms
    if len(imgs) == 1 and imgs[0][1].split("?")[0].endswith(".mp4"):
        (a, s, cap), = imgs
        s = s[len(SITE):] if s.startswith(SITE + "/") else s
        poster = re.sub(r"\.mp4(\?.*)?$", ".jpg", s)
        return (f'<figure class="md-figure md-video w-richtext-align-fullwidth"><video src="{esc(s)}" poster="{esc(poster)}" muted loop autoplay playsinline preload="metadata" aria-label="{esc(a)}"></video>'
                + (f"<figcaption>{esc(cap)}</figcaption>" if cap else "") + "</figure>")
    if len(imgs) > 1:
        return f'<div class="md-gallery md-gallery--{min(len(imgs), 4)}">' + "".join(tag(a, s) for a, s, _ in imgs) + "</div>"
    (a, s, cap), = imgs
    return f'<figure class="md-figure w-richtext-align-fullwidth w-richtext-figure-type-image"><div>{tag(a, s)}</div>' + (f"<figcaption>{esc(cap)}</figcaption>" if cap else "") + "</figure>"


def md_to_html(md: str, figs: list[str]) -> str:
    md = re.sub(r"<!--.*?-->", "", md, flags=re.S)
    md = re.sub(r"^# .*\n", "", md, count=1, flags=re.M)
    def inline(s):  # **หนา** · *เอียง* · `โค้ด` · [ลิงก์](url) — ลิงก์นอกเว็บเปิดแท็บใหม่
        t = esc(s).replace("&quot;", '"').replace("&#x27;", "'")
        t = re.sub(r"`([^`]+)`", r"<code>\1</code>", t)
        t = re.sub(r"\[([^\]]+)\]\(((?:https?://|/)[^)\s]+)\)", lambda m: f'<a href="{m.group(2)}"' + ("" if m.group(2).startswith((SITE, "/")) else ' target="_blank" rel="noopener"') + f">{m.group(1)}</a>", t)
        t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
        return re.sub(r"(?<![*\w])\*(?!\s)(.+?)(?<!\s)\*(?!\*)", r"<em>\1</em>", t)
    out, h2 = [], 0
    for block in re.split(r"\n\s*\n", md.strip()):
        lines = block.split("\n")
        if block.strip() == "---":
            out.append("<hr/>")
        elif block.startswith("### "):  # หัวข้อย่อย (ไม่นับในทางลัด #sN)
            out.append(f"<h3>{inline(block[4:].strip())}</h3>")
        elif block.startswith("## "):
            out.append(f'<h2 id="s{h2 + 1}">{inline(block[3:].strip())}</h2>')
            if h2 < len(figs) and figs[h2]:
                out.append(figs[h2])
            h2 += 1
        elif all(l.startswith("|") for l in lines) and len(lines) > 2:  # ตาราง markdown: แถวแรก = หัว · แถว --- ข้าม
            rows = [[c.strip() for c in l.strip().strip("|").split("|")] for l in lines if not re.match(r"^\|[\s:|-]+\|$", l.strip())]
            out.append('<div class="md-table"><table><thead><tr>' + "".join(f"<th>{inline(c)}</th>" for c in rows[0]) + "</tr></thead><tbody>"
                       + "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in rows[1:]) + "</tbody></table></div>")
        elif all(l.startswith("- ") for l in lines):
            out.append("<ul>" + "".join(f"<li>{inline(l[2:])}</li>" for l in lines) + "</ul>")
        elif block.startswith("> "):
            say = ' class="ap-say"' if lines[0][2:].lstrip().startswith(("“", '"')) else ""  # คำพูด → บับเบิล (article.css .ap-say)
            out.append(f"<blockquote{say}>" + "<br/>".join(inline(l[2:]) for l in lines) + "</blockquote>")
        elif all(re.match(r"↳\s*\d+\.", l) for l in lines):  # ทางลัด → ลิงก์ไปหัวข้อ ## ที่ N (id="sN")
            out.append("<p class=\"ap-toc-list\">" + "<br/>".join(re.sub(r"↳\s*(\d+)\.\s*(.*?)\s*$", lambda m: f'↳ <a href="#s{m.group(1)}">{m.group(1)}. {inline(m.group(2))}</a>', l) for l in lines) + "</p>")
        elif len(lines) == 1 and (m := EMBED.fullmatch(block.strip())):  # <iframe src="https://…" title="…"></iframe> = หน้าเว็บจริงฝังในกรอบ (article.css .md-embed)
            out.append(f'<figure class="md-figure md-embed w-richtext-align-fullwidth"><div class="md-embed__frame"><iframe src="{esc(m.group(1))}" title="{esc(m.group(2))}" loading="lazy" referrerpolicy="no-referrer"></iframe></div></figure>')
        elif all(IMG.fullmatch(l.strip()) for l in lines):
            out.append(md_images([IMG.fullmatch(l.strip()).groups() for l in lines]))
        else:
            out.append("<p>" + "".join(inline(l.rstrip()) + ("<br/>" if l.endswith("  ") and i < len(lines) - 1 else (" " if i < len(lines) - 1 else "")) for i, l in enumerate(lines)) + "</p>")
    return "".join(out)


def card_values(t: str, slug: str):
    """ค่าของการ์ดบทความ slug ในหน้ารวม (ไว้แทนที่เป็นบทความใหม่)"""
    m = re.search(r'<div role="listitem" class="w-dyn-item"><div class="blog-post-wrapper"><a href="[^"]*' + slug + r'[^"]*".*?</div></div></div></div></div>', t, re.S)
    return m.group(0) if m else None


def main(spec_path):
    sp = json.loads(Path(spec_path).read_text())
    slug, date = sp["slug"], sp["date"]
    y, mo, d = map(int, date.split("-"))
    cat_th, cat_en = CAT[sp["category"]]
    # รูปประกอบ → blog/img/<slug>/ · illus[i] = ภาพใต้ ## ที่ i+1 : "path" | {"th": path, "en": path} | [หลายภาพ] · "" = ไม่มี
    figs = {"th": [], "en": []}
    (MF / f"blog/img/{slug}").mkdir(parents=True, exist_ok=True)
    for i, sec in enumerate(sp.get("illus", []), 1):
        sec = sec if isinstance(sec, list) else ([sec] if sec else [])
        html_sec = {"th": "", "en": ""}
        for k, item in enumerate(sec, 1):
            for lang in ("th", "en"):
                src = item[lang] if isinstance(item, dict) else item
                name = f"s{i}-{k}" + (f"-{lang}" if isinstance(item, dict) else "")
                im = Image.open(ROOT / src).convert("RGB"); im.thumbnail((1400, 1400))
                im.save(MF / f"blog/img/{slug}/{name}.webp", "WEBP", quality=82, method=6)
                w, h = im.size
                alt = (sp[lang].get("illus_alt") or {}).get(f"{i}-{k}", "")
                html_sec[lang] += f'<figure class="w-richtext-align-fullwidth w-richtext-figure-type-image"><div><img src="/blog/img/{slug}/{name}.webp" alt="{esc(alt)}" loading="lazy" width="{w}" height="{h}" /></div></figure>'
        for lang in ("th", "en"):
            figs[lang].append(html_sec[lang])

    for lang in ("th", "en"):
        L = sp[lang]; pre = "" if lang == "th" else "en/"
        tpl = (MF / f"{pre}blog/{TEMPLATE}.html").read_text()
        url = f"{SITE}/{pre}blog/{slug}"
        t = tpl
        # head
        old_desc = re.search(r'<meta content="([^"]*)" name="description"/>', t).group(1)
        old_seo = re.search(r'<meta content="([^"]*)" property="og:title"/>', t).group(1)
        t = t.replace(old_desc, esc(L["desc"])).replace(old_seo, esc(L["seo_title"]))
        t = re.sub(r"<title>[^<]*</title>", f"<title>{esc(L['seo_title'])}</title>", t, count=1)
        t = t.replace(f"/blog/{TEMPLATE}", f"/blog/{slug}").replace(f"covers/{TEMPLATE}-en-og.jpg", f"covers/{slug}-en-og.jpg").replace(f"covers/{TEMPLATE}-og.jpg", f"covers/{slug}-og.jpg")
        ld = re.search(r'(<script type="application/ld\+json" id="tp-page-ld">)(.*?)(</script>)', t, re.S)
        j = json.loads(ld.group(2)); j.update(headline=L["title"], description=L["desc"], datePublished=date)
        t = t.replace(ld.group(0), ld.group(1) + json.dumps(j, ensure_ascii=False) + ld.group(3))
        # หัวบทความ
        t = re.sub(r'<h1 class="ap-title">.*?</h1>', f'<h1 class="ap-title">{esc(L["title"])}</h1>', t, count=1, flags=re.S)
        t = re.sub(r'(<div class="ap-tags"><a href="\.\./blog-category/)[^"]*(\.html" class="ap-tag">)[^<]*', rf'\g<1>{sp["category"]}\g<2>{cat_th if lang == "th" else cat_en}', t, count=1)
        shown = f"{d} {TH_MONTH[mo - 1]} {y}" if lang == "th" else f"{EN_MON[mo - 1]} {d}, {y}"
        t = re.sub(r'<time datetime="[^"]*">[^<]*</time>', f'<time datetime="{date}">{shown}</time>', t, count=1)
        mins = sp[f"minutes_{lang}"]
        t = re.sub(r"อ่าน \d+ นาที" if lang == "th" else r"\d+ min read", f"อ่าน {mins} นาที" if lang == "th" else f"{mins} min read", t, count=1)
        alt_cover = ("ปกบทความ: " if lang == "th" else "Cover: ") + L["title"]
        t = re.sub(r'<figure class="ap-cover"><img src="[^"]*" alt="[^"]*" width="\d+" height="\d+"', f'<figure class="ap-cover"><img src="/blog/covers/{slug}.webp" alt="{esc(alt_cover)}" width="1280" height="672"', t, count=1)
        # เนื้อหา: แทนทั้งกล่อง ap-content
        a = t.index('<div class="rich-text w-richtext ap-content">') + len('<div class="rich-text w-richtext ap-content">')
        b = t.index('</div><section class="ap-author"')
        body = md_to_html((ROOT / L["md"]).read_text() if not Path(L["md"]).is_absolute() else Path(L["md"]).read_text(), figs[lang])
        t = t[:a] + body + t[b:]
        if "md-gallery" in body:  # แกลเลอรีใช้ CSS ใหม่ใน article.css → ดึงเวอร์ชันใหม่ (หน้าเก่าไม่ต้องแตะ)
            t = re.sub(r"article\.css\?v=\d+", "article.css?v=10", t)
        if lang == "en" and (MF / f"blog/covers/{slug}-en.webp").exists():  # ปกอังกฤษ (blog-render.mjs --en)
            t = t.replace(f"covers/{slug}.webp", f"covers/{slug}-en.webp").replace(f"covers/{slug}-og.jpg", f"covers/{slug}-en-og.jpg")
        (MF / f"{pre}blog/{slug}.html").write_text(t)
        import subprocess; subprocess.run([sys.executable, str(ROOT / "tools/faq-ld.py"), str(MF / f"{pre}blog/{slug}.html")], check=True)  # หัวข้อคำถาม → FAQPage
        print("หน้า", f"{pre}blog/{slug}.html")

        # การ์ด: โคลนการ์ดต้นแบบในแต่ละหน้ารวม แทรกเป็นใบแรก
        for page, keep in ((f"{pre}blog.html", None), (f"{pre}index.html", 3), (f"{pre}blog-category/{sp['category']}.html", None)):
            p = MF / page; s = p.read_text()
            if f"blog/{slug}.html" in s:  # การ์ดมีแล้ว (เช่นจากร่างแรก) → อัปเดตชื่อ/คำโปรยตาม spec ไม่งั้นค้าง "[EN draft]"
                c = card_values(s, f"blog/{slug}.html")
                if c:
                    nc = re.sub(r'(<h3 class="title blog-post">).*?(</h3>)', lambda m: m.group(1) + esc(L["title"]) + m.group(2), c, count=1)
                    nc = re.sub(r'(<p class="paragraph blog-post">).*?(</p>)', lambda m: m.group(1) + esc(L["excerpt"]) + m.group(2), nc, count=1)
                    if nc != c: p.write_text(s.replace(c, nc)); print("อัปเดตการ์ด", page)
                continue
            src = TEMPLATE if card_values(s, TEMPLATE) else (re.search(r'class="blog-post-wrapper"><a href="[^"]*blog/([a-z0-9-]+)\.html', s) or [None, None])[1]  # ต้นแบบหลุดจากหน้า → ใช้การ์ดใบแรก
            card = card_values(s, src) if src else None
            if not card:
                print("ไม่มีการ์ดต้นแบบ", page); continue
            tl = re.search(r'<h3 class="title blog-post">(.*?)</h3>', card).group(1)
            ex = re.search(r'<p class="paragraph blog-post">(.*?)</p>', card).group(1)
            cov = f"{slug}-en" if lang == "en" and (MF / f"blog/covers/{slug}-en.webp").exists() else slug
            new = (card.replace(f"blog/{src}.html", f"blog/{slug}.html").replace(f"covers/{src}-en.webp", f"covers/{cov}.webp").replace(f"covers/{src}.webp", f"covers/{cov}.webp")
                   .replace(tl, esc(L["title"])).replace(ex, esc(L["excerpt"])))
            new = re.sub(r'(class="bp-cover" src="[^"]*" alt=")[^"]*"', lambda m: m.group(1) + esc(alt_cover) + '"', new, count=1)
            new = re.sub(r'(blog-category/)[a-z]+(\.html" class="blog-post-category">)[^<]*', lambda m: m.group(1) + sp["category"] + m.group(2) + (cat_th if lang == "th" else cat_en), new, count=1)  # ป้ายหมวดตามบทความ ไม่ใช่ของการ์ดต้นแบบ
            if "blog-category/" in page:  # การ์ดโคลนจากหน้าอื่นมี ./blog-category/ → ในหน้าหมวดกลายเป็น blog-category/blog-category/ (ลิงก์เสีย)
                new = new.replace('href="./blog-category/', 'href="./')
            new = re.sub(r'<div class="blog-post-date">[^<]*</div>', f'<div class="blog-post-date">{EN_MONTH[mo - 1] if "index" in page else EN_MON[mo - 1]} {d}, {y}</div>', new, count=1)
            new = re.sub(r"<div>\d+</div><div>([\s\xa0])(นาที|min read)</div>", lambda m: f"<div>{mins}</div><div>{m.group(1)}{m.group(2)}</div>", new, count=1)  # ช่องว่างหน้า "นาที" เป็น NBSP
            first = s.index('<div role="listitem" class="w-dyn-item">', s.index(card) - 20000 if False else 0)
            # แทรกก่อนการ์ดใบแรกของลิสต์เดียวกับการ์ดต้นแบบ
            lst = s.rfind('<div role="list"', 0, s.index(card)); first = s.index('<div role="listitem"', lst)
            s = s[:first] + new + s[first:]
            if keep:  # หน้าแรกโชว์จำนวนเท่าเดิม → ตัดใบท้ายของลิสต์นั้น
                items = list(re.finditer(r'<div role="listitem" class="w-dyn-item"><div class="blog-post-wrapper">.*?</div></div></div></div></div>', s[lst:], re.S))
                if len(items) > keep:
                    last = items[keep]; s = s[:lst + last.start()] + s[lst + last.end():]
            p.write_text(s); print("การ์ด", page)

    # sitemap + llms.txt
    sm = MF / "sitemap.xml"; x = sm.read_text()
    if f"/blog/{slug}<" not in x:
        alt = lambda: "".join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{SITE}/{p}blog/{slug}"/>' for h, p in (("th", ""), ("en", "en/"), ("x-default", "")))
        rows = "".join(f"  <url><loc>{SITE}/{p}blog/{slug}</loc><lastmod>{date}</lastmod>{alt()}</url>\n" for p in ("", "en/"))
        x = x.replace(f"  <url><loc>{SITE}/blog/{TEMPLATE}</loc>", rows + f"  <url><loc>{SITE}/blog/{TEMPLATE}</loc>", 1); sm.write_text(x); print("sitemap")
    ll = MF / "llms.txt"; tx = ll.read_text()
    if f"/blog/{slug})" not in tx:
        line = f"- [{sp['th']['title']}]({SITE}/blog/{slug}): {sp['th']['excerpt']}\n"
        i = tx.index(f"- [", tx.index(f"{SITE}/blog/") - 200); tx = tx[:i] + line + tx[i:]; ll.write_text(tx); print("llms.txt")

    today = __import__("datetime").date.today().isoformat()
    x = sm.read_text(); x2 = re.sub(rf"(<loc>{re.escape(SITE)}/(?:en/)?blog/{slug}</loc><lastmod>)[^<]*", rf"\g<1>{today}", x)
    if x2 != x: sm.write_text(x2); print("sitemap lastmod", today)
    relink()
    seo((slug, today))


ROBOTS = '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"/>'


def seo(modified=None):
    """ทุกหน้าของ myfolio: meta robots (Google Discover โชว์รูปใหญ่) · ทุกบทความ: dateModified + BreadcrumbList · ทำซ้ำได้"""
    for p in MF.rglob("*.html"):
        t = o = p.read_text()
        if "<head" in t and 'name="robots"' not in t:
            t = t.replace("</title>", "</title>" + ROBOTS, 1)
        rel = p.relative_to(MF).as_posix()
        m = re.fullmatch(r"(en/)?blog/([^/]+)\.html", rel)
        ld = re.search(r'(<script type="application/ld\+json" id="tp-page-ld">)(.*?)(</script>)', t, re.S)
        if m and ld:
            pre, slug = m.group(1) or "", m.group(2)
            j = json.loads(ld.group(2))
            if modified and modified[0] == slug:
                j["dateModified"] = modified[1]
            j.setdefault("dateModified", j.get("datePublished"))
            t = t.replace(ld.group(0), ld.group(1) + json.dumps(j, ensure_ascii=False) + ld.group(3))
            th = not pre
            tag = re.search(r'<div class="ap-tags"><a href="\.\./blog-category/([^"]+)\.html" class="ap-tag">([^<]+)</a>', t)
            crumbs = [("หน้าแรก" if th else "Home", f"{SITE}/{pre}".rstrip("/")), ("บล็อก" if th else "Blog", f"{SITE}/{pre}blog")]
            if tag:
                crumbs.append((html.unescape(tag.group(2)), f"{SITE}/{pre}blog-category/{tag.group(1)}"))
            crumbs.append((j.get("headline", slug), f"{SITE}/{pre}blog/{slug}"))
            bc = json.dumps({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": i, "name": n, "item": u} for i, (n, u) in enumerate(crumbs, 1)]}, ensure_ascii=False)
            tagb = f'<script type="application/ld+json" id="tp-crumb-ld">{bc}</script>'
            t = re.sub(r'<script type="application/ld\+json" id="tp-crumb-ld">.*?</script>', lambda _: tagb, t, count=1, flags=re.S) if 'id="tp-crumb-ld"' in t else t.replace(ld.group(3), ld.group(3) + tagb, 1)
        if t != o:
            p.write_text(t)


def relink():
    """แถบ "บทความล่าสุด" + ปุ่มก่อนหน้า/ถัดไป ของทุกบทความในเครื่อง ตามลำดับการ์ดในหน้ารวม (ใหม่→เก่า · วนรอบ)"""
    for lang, pre in (("th", ""), ("en", "en/")):
        s = (MF / f"{pre}blog.html").read_text()
        posts = []
        for c in re.finditer(r'<a href="([^"]+)"[^>]*class="blog-post-link[^"]*"><img class="bp-cover" src="([^"]+)" alt="([^"]*)"[^>]*><h3 class="title blog-post">(.*?)</h3>', s):
            href, cover, alt, title = c.groups()
            local = href.startswith("./blog/")
            posts.append(dict(slug=href.split("/")[-1].removesuffix(".html") if local else None, href=href[len("./blog/"):].removesuffix(".html") if local else href, cover=cover, alt=alt, title=title, local=local))
        local = [p for p in posts if p["local"]]
        for me in local:
            f = MF / f"{pre}blog/{me['slug']}.html"; t = f.read_text()
            # ponytail: บทความล่าสุด 5 เรื่อง ไม่รวมเรื่องที่อ่านอยู่ (แทนสั่ง 2 ธ.ค. 2026)
            rank = '<ol class="ap-rank">' + "".join(
                f'<li><a href="./{p["href"]}" class="ap-rank-item"><span class="ap-rank-thumb"><img src="{p["cover"]}" alt="{p["alt"]}" loading="lazy" width="112" height="63"><span class="ap-rank-no" aria-hidden="true">{n}</span></span><span class="ap-rank-title"><span class="ap-rank-t">{p["title"]}</span></span></a></li>'
                for n, p in enumerate([p for p in local if p is not me][:5], 1)) + "</ol>"
            t = re.sub(r'<ol class="ap-rank">.*?</ol>', lambda m: rank, t, count=1, flags=re.S)
            i = posts.index(me); nxt, prv = posts[i - 1], posts[(i + 1) % len(posts)]  # ถัดไป = ใหม่กว่า · ก่อนหน้า = เก่ากว่า (วนรอบ)
            from icons import CHEV_L, CHEV_R
            lab = (CHEV_L + "บทความก่อนหน้า", "บทความถัดไป" + CHEV_R) if lang == "th" else (CHEV_L + "Previous article", "Next article" + CHEV_R)
            a = lambda p, k, l: (f'<a href="{"./" + p["href"] if p["local"] else p["href"]}"{"" if p["local"] else " target=\"_blank\" rel=\"noopener\""} class="ap-pn-item ap-pn-{k}"><span class="ap-pn-label">{l}</span><span class="ap-pn-title">{p["title"]}</span></a>')
            t = re.sub(r'(<nav class="ap-pn"[^>]*>).*?</nav>', lambda m: m.group(1) + a(prv, "prev", lab[0]) + a(nxt, "next", lab[1]) + "</nav>", t, count=1, flags=re.S)
            f.write_text(t)
        print("relink", lang, [p["slug"] for p in local])


def selftest():
    u = f"{SITE}/blog/img/x/a.webp?v=2"
    h = md_to_html(f'## A\n\n![หนึ่ง]({u} "คำบรรยาย")\n\n![สอง](/b.webp)\n\n![1](/1.webp)\n![2](/2.webp)\n![3](/3.webp)\n\n↳ 1. A', [])
    assert '<figure class="md-figure w-richtext-align-fullwidth w-richtext-figure-type-image"><div><img src="/blog/img/x/a.webp?v=2" alt="หนึ่ง" loading="lazy" /></div><figcaption>คำบรรยาย</figcaption></figure>' in h, h
    assert '<figure class="md-figure w-richtext-align-fullwidth w-richtext-figure-type-image"><div><img src="/b.webp" alt="สอง" loading="lazy" /></div></figure>' in h, h
    e = md_to_html('<iframe src="https://a.b/" title="จริง"></iframe>', [])
    assert '<div class="md-embed__frame"><iframe src="https://a.b/" title="จริง" loading="lazy"' in e, e
    v = md_to_html(f'![คลิป]({SITE}/blog/img/x/c.mp4 "บรรยาย")', [])
    assert '<video src="/blog/img/x/c.mp4" poster="/blog/img/x/c.jpg" muted loop autoplay playsinline preload="metadata" aria-label="คลิป"></video><figcaption>บรรยาย</figcaption>' in v, v
    assert md_to_html("### ย่อย", []) == "<h3>ย่อย</h3>"
    assert 'md-gallery--4' in md_to_html('![1](/1.webp)\n![2](/2.webp)\n![3](/3.webp)\n![4](/4.webp)', []), 'strip'
    g = md_to_html('![ค](/c.mp4)\n![ร](/r.webp)', [])
    assert '<div class="md-gallery md-gallery--2"><video src="/c.mp4" poster="/c.jpg" muted loop autoplay playsinline' in g, g
    assert '<a href="https://x.com/a" target="_blank" rel="noopener">x</a>' in md_to_html('ดู [x](https://x.com/a)', []), 'link'
    assert '<td>1</td>' in md_to_html('| a | b |\n|---|---|\n| 1 | 2 |', []), 'table'
    assert '<blockquote class="ap-say">“ไปกันไหม”</blockquote>' in md_to_html('> “ไปกันไหม”', []), 'say bubble'
    assert '<div class="md-gallery md-gallery--3"><img src="/1.webp" alt="1" loading="lazy" /><img src="/2.webp"' in h, h
    assert '↳ <a href="#s1">1. A</a>' in h and "<p>!" not in h, h
    print("selftest ok")


if __name__ == "__main__":
    {"--relink": relink, "--seo": seo, "--selftest": selftest}.get(sys.argv[1], lambda: main(sys.argv[1]))()
