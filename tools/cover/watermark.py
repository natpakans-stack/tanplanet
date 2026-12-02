# ลายน้ำ tanplanet: โลโก้พระอาทิตย์สีขาวอย่างเดียว มุมขวาล่าง · ใช้: python3 watermark.py <in> <out.webp>
import sys
from PIL import Image, ImageFilter
LOGO = "/Volumes/My Passport/Projects/tanplanet/tanplanet-sites/myfolio/logo-header.png"
im = Image.open(sys.argv[1]).convert("RGBA"); W, H = im.size
logo = Image.open(LOGO).convert("RGBA")
lh = max(20, int(min(W, H) * 0.06))  # ponytail: สัดส่วนคงที่ 6% ของด้านสั้น — ปรับตรงนี้ถ้าเล็ก/ใหญ่ไป
logo = logo.resize((int(logo.width * lh / logo.height), lh), Image.LANCZOS)
a = logo.getchannel("A"); m = int(min(W, H) * 0.04)
layer = Image.new("RGBA", im.size, (0, 0, 0, 0)); layer.paste((255, 255, 255, 255), (W - m - logo.width, H - m - lh), a)
al = layer.getchannel("A")
shadow = Image.new("RGBA", im.size, (0, 0, 0, 0)); shadow.putalpha(al.point(lambda v: int(v * 0.5)).filter(ImageFilter.GaussianBlur(max(2, lh // 10))))
im.alpha_composite(shadow, (1, 1)); layer.putalpha(al.point(lambda v: int(v * 0.85))); im.alpha_composite(layer)
out = im.convert("RGB")
out.save(sys.argv[2], "JPEG", quality=85) if sys.argv[2].endswith(".jpg") else out.save(sys.argv[2], "WEBP", quality=84, method=6)
