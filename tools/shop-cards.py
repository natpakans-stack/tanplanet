#!/usr/bin/env python3
"""การ์ดหนังสือจากร้าน ท้ายเนื้อหาบทความ/ผลงานที่เรื่องตรงกัน (TH+EN) · รันซ้ำได้ แก้ที่นี่ที่เดียว · ใช้: python3 tools/shop-cards.py
หน้าตา = .ap-book ใน myfolio/blog/article.css · build.sh เรียกให้หลังสร้างหน้าใหม่"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHOP = "https://shop.tanplanet.work"
# slug: (พื้น, ตัวหนังสือ, ชื่อ, ประโยคเดียว, ชื่อ EN, ประโยค EN)
BOOK = {
    "youtube-channel": ("#dc2616", "#fff", "ปั้นช่อง YouTube ให้คนดูจนจบ", "หาแนว เปิด 3 วิแรก เรียงให้คนดูต่อ และอ่านกราฟหลังบ้าน", "Build a YouTube channel people watch to the end", "Find your niche, nail the first 3 seconds and read your analytics"),
    "clip-covers": ("#0a30b4", "#fff", "ออกแบบปกคลิปให้คนกด", "ปกคลิปและแบนเนอร์บทความ 132 สูตร 26 หมวด", "Design clip covers people click", "132 cover and banner recipes in 26 groups"),
    "faceless-clips": ("#1b1218", "#fff", "ไม่ออกหน้าก็มีช่องได้", "หาสินค้า เสียงพากย์ และให้เครื่องทำคลิปเองทั้งคืน", "A channel without showing your face", "Find products, add voice-over and let a machine make clips overnight"),
    "ai-routine": ("#0a3828", "#fff", "ให้ AI ทำงานซ้ำแทน", "ยกงานซ้ำให้ AI และมีสรุปงานเข้า Telegram ตอนเช้า", "Let AI do the repeat work", "Hand repeat work to AI and get a morning summary in Telegram"),
    "money-coach": ("#f9e4c9", "#1f2f63", "รู้ทุกบาท ให้ AI เป็นโค้ชการเงิน", "เห็นเงินเข้าออกทุกทาง กระทบยอด และมี AI ช่วยเตือน", "Know every baht with an AI money coach", "See every inflow and outflow, reconcile, and get AI reminders"),
    "usable-web": ("#1d1026", "#fff", "เว็บที่คนใช้เป็น ไม่ใช่แค่สวย", "วาดทางเดินคนใช้ ตรวจเว็บเป็น และสั่ง AI หรือคนทำได้ตรง", "Websites people can actually use", "Map the journey, check your site and brief AI or developers clearly"),
    "trip-web": ("#0b5f4d", "#fff", "ทำเว็บทริปให้ทั้งบ้านใช้", "แผน แผนที่ ใบจอง และหารเงิน ในลิงก์เดียว", "A trip website the whole family can use", "Plans, maps, bookings and bill splitting in one link"),
}
PAGE = {
    "youtube-channel": ["shotdeck-portfolio", "takra-media-review", "host-monitor-portfolio"],
    "clip-covers": ["motion-reel-portfolio", "book-screenshot-portfolio"],
    "faceless-clips": ["shotdeck-box-portfolio", "ugc-extension-portfolio", "ugc-studio-portfolio", "content-engine-portfolio", "live-rebroadcast-portfolio", "avatar-commerce-portfolio", "media-sniffer-portfolio"],
    "ai-routine": ["jira-tasks-portfolio", "live-arduino-portfolio", "ring-bot-billing-portfolio", "chatbot-farm-portfolio", "drive-autosort-portfolio", "model-switcher-portfolio", "one-year-ai-company", "orca-review"],
    "money-coach": ["megacoach-portfolio", "android-box-portfolio"],
    "usable-web": ["hospital-site-portfolio", "club-revamp-portfolio", "linen-lookbook-portfolio", "agency-site-portfolio", "flower-shop-portfolio", "agri-ecommerce-portfolio", "design-inspector-for-claude-portfolio", "designer-vs-dev-ai", "web-personality", "nocnoc-9-lessons"],
    "trip-web": ["trip-cnx-portfolio", "taiwan-trip-portfolio", "hangun-portfolio", "trips-tanplanet-v2", "taiwan-6-days", "zhangjiajie-6-days", "south-vietnam-saigon-mui-ne-dalat", "legoland-universal-johor-singapore", "hongkong-liverpool"],
}
OLD = re.compile(r'<aside class="ap-book".*?</aside>', re.S)


def card(slug, en):
    c, on, th, line, t_en, l_en = BOOK[slug]
    title, sub, tag, go, label = (t_en, l_en, "E-book in Thai", "See what's inside", "Related e-book") if en else (th, line, "อีบุ๊กจากเรื่องนี้", "ดูว่าในเล่มมีอะไร", "อีบุ๊กที่เกี่ยวข้อง")
    return (f'<aside class="ap-book" aria-label="{label}" style="--c:{c};--on:{on}"><a href="{SHOP}/p/{slug}"><img src="{SHOP}/covers/{slug}.webp" alt="" width="750" height="1000" loading="lazy" decoding="async">'
            f"<span><small>{tag}</small><b>{title}</b><span>{sub}</span><i>{go}</i></span></a></aside>")


n = miss = 0
for book, pages in PAGE.items():
    for page in pages:
        blog = not page.endswith("-portfolio")
        for f, en in [(ROOT / (f"tanplanet-sites/myfolio/blog/{page}.html" if blog else f"{page}/index.html"), False), (ROOT / (f"tanplanet-sites/myfolio/en/blog/{page}.html" if blog else f"en/{page}/index.html"), True)]:
            s = f.read_text() if f.exists() else ""
            if s.count('<section class="ap-author"') != 1:
                print("ข้าม (ไม่มีหน้า หรือไม่มีจุดวาง):", f.relative_to(ROOT)); miss += 1; continue
            t = OLD.sub("", s).replace('<section class="ap-author"', card(book, en) + '<section class="ap-author"')
            t = re.sub(r"article\.css\?v=\d+", "article.css?v=11", t)
            if t != s:
                f.write_text(t)
            n += 1
print(f"การ์ดหนังสือ {n} หน้า · ข้าม {miss}")
