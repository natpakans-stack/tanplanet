#!/usr/bin/env python3
"""หน้า 404 ของ myfolio (Vercel) + projects (GitHub Pages) — เปลือกเดียวกับหน้าบล็อก · ลิงก์เป็น URL เต็ม (404 ถูกเสิร์ฟได้ทุก path)
ใช้: python3 tools/gen-404.py [--local]
ภาษา: เปิดจาก /en/... = อังกฤษ (สลับข้อความด้วย JS ตัวเล็ก) · อื่น ๆ = ไทย
"""
import os
import re
import runpy
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
g = runpy.run_path(str(ROOT / "tools/gen-myfolio-projects.py"), run_name="lib")
MF, absolutize, BASE = Path(os.environ.get("MF", g["MF"])), g["absolutize"], g["BASE"]  # MF=~/Work/... ตอนทำบนก๊อป SSD
PROJ = "http://localhost:3003" if "--local" in sys.argv else g["PROJ"]

T = {  # (ไทย, อังกฤษ)
    "title": ("ไม่พบหน้านี้", "Page not found"),
    "title2": ("หน้านี้หลงไปนอกวงโคจร", "This page drifted out of orbit"),
    "lead": ("ลิงก์อาจเก่าหรือพิมพ์ผิด ลองเริ่มจากหน้าแรก หรือดูผลงานทั้งหมดก็ได้", "The link may be old or mistyped. Start from the home page, or browse all projects."),
    "home": ("กลับหน้าแรก", "Back to home"),
    "work": ("ดูผลงานทั้งหมด", "See all projects"),
}

FACE = "https://tanplanet.work/_ext/framerusercontent.com/images/c0z2TLP8Vruh4UchIrSxQOCMIk__scale-down-to=512_width=720_height=720.png"
# ฉากอวกาศชุดเดียวกับ 404 ของ tanplanet.work แต่อยู่ในกรอบใต้แถบหัวของเว็บ → เมนู/เรซูเม่/TH-EN ยังกดไปต่อได้ (ผู้ใช้เลือกแบบผสม 12 ธ.ค. 2026)
STARS = ",".join(f"radial-gradient(1px 1px at {x}% {y}%,#fff8 50%,transparent 51%)" for x, y in
                 ((12, 18), (78, 12), (64, 72), (30, 82), (90, 58), (46, 30), (6, 62), (56, 8), (22, 44), (84, 86), (70, 40), (38, 6), (18, 70), (94, 34)))
CSS = (".nf{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:center;align-items:center;box-sizing:border-box;min-height:calc(100dvh - 140px);margin:16px 24px 24px;padding:56px 24px;border-radius:32px;background:#121212;color:#fafafa;text-align:center;isolation:isolate}"
       f".nf::before{{content:'';position:absolute;inset:0;z-index:-1;background-image:{STARS};animation:nf-tw 5s ease-in-out infinite alternate}}"
       ".nf::after{content:'';position:absolute;z-index:-1;left:50%;top:50%;width:max(70vmin,520px);aspect-ratio:1;translate:-50% -58%;border-radius:50%;filter:blur(28px);"
       "background:radial-gradient(circle,#000 52%,transparent 71%),radial-gradient(120% 90% at 30% 10%,#7a45a0cc,#3d2a7a66 45%,transparent 70%);"
       "-webkit-mask-image:linear-gradient(#000 35%,transparent 92%);mask-image:linear-gradient(#000 35%,transparent 92%)}"
       ".nf .nf-glow{position:absolute;inset:auto 0 0;height:60%;z-index:-1;background:radial-gradient(120% 100% at 50% 100%,#6b3fa0aa,#3d2a7a55 35%,transparent 70%)}"
       "@keyframes nf-tw{from{opacity:.35}to{opacity:1}}"
       ".nf .nf-code{display:flex;align-items:center;justify-content:center;gap:.04em;margin:0;font:600 clamp(110px,20vw,220px)/1 var(--tp-font-display);letter-spacing:-.04em;color:#fafafa;text-shadow:0 0 60px #8b5cf655}"
       ".nf .nf-code img{width:.92em;height:.92em;animation:nf-fl 4s ease-in-out infinite;filter:drop-shadow(0 10px 30px #8b5cf666)}"
       "@keyframes nf-fl{50%{transform:translateY(-10px) rotate(-6deg)}}"
       ".nf h1{margin:18px 0 0;font:600 clamp(26px,5vw,36px)/1.3 var(--tp-font-display);color:#fafafa}"
       ".nf p{margin:12px 0 0;max-width:520px;font-size:17px;line-height:1.7;color:#fafafa99}"
       ".nf-act{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:32px}"
       ".nf-act a{display:inline-flex;align-items:center;justify-content:center;min-width:180px;height:48px;padding:0 24px;border-radius:999px;font-weight:600;text-decoration:none;transition:transform .15s}"
       ".nf-act a:hover{transform:translateY(-2px)}.nf-act a:focus-visible{outline:2px solid #c9b8ff;outline-offset:3px}"
       ".nf-act .solid{background:#fafafa;color:#121212}.nf-act .ghost{background:#ffffff1a;color:#fafafa}"
       "@media (max-width:767px){.nf{margin:8px 12px 16px;border-radius:24px}}"
       "@media (prefers-reduced-motion:reduce){.nf::before,.nf .nf-code img{animation:none}}")


def page(lang):
    en = lang == "en"
    i = 1 if en else 0
    s = (MF / ("en/blog.html" if en else "blog.html")).read_text()
    a, b = s.find('<div class="section'), s.find("<footer")
    head, foot = absolutize(s[:a], lang), absolutize(s[b:], lang)
    head = re.sub(r"<title>[^<]*</title>", f"<title>404 — {T['title'][i]} · Natpakan Sirirat</title>", head, count=1)
    head = re.sub(r'<link rel="(canonical|alternate)"[^>]*>', "", head)
    head = re.sub(r'<script type="application/ld\+json">.*?</script>', "", head, flags=re.S)
    head = head.replace(' aria-current="page"', "").replace(" w--current", "")  # ไม่มีเมนูไหน active
    head = re.sub(r'(<a class="lang-switch" href=")[^"]*', rf'\g<1>{BASE}/' + ("" if en else "en/"), head)
    head = head.replace("</head>", '<meta name="robots" content="noindex"><style>' + CSS + "</style></head>", 1)
    main = (f'<main class="nf" role="main"><div class="nf-glow" aria-hidden="true"></div><p class="nf-code" aria-label="404"><span aria-hidden="true">4</span><img src="{FACE}" alt=""><span aria-hidden="true">4</span></p><h1>{T["title2"][i]}</h1><p>{T["lead"][i]}</p>'
            f'<div class="nf-act"><a class="solid" href="{BASE}/{"en/" if en else ""}">{T["home"][i]}</a>'
            f'<a class="ghost" href="{PROJ}/{"en/" if en else ""}">{T["work"][i]}</a></div></main>')
    if not en:  # ponytail: โฮสต์เสิร์ฟ 404.html ไฟล์เดียว → path /en/ ส่งไปฉบับอังกฤษ (URL เปลี่ยนเป็น /en/404 · noindex)
        main += '<script>if(/^\\/en(\\/|$)/.test(location.pathname)&&!/\\/en\\/404/.test(location.pathname))location.replace("/en/404")</script>'
    foot = foot.replace(' aria-current="page"', "").replace(" w--current", "")
    return head + main + foot


def main():
    for root in (MF, ROOT):
        for lang, rel in (("th", "404.html"), ("en", "en/404.html")):
            (root / rel).write_text(page(lang))
            print("ok", root / rel)


if __name__ == "__main__":
    main()
