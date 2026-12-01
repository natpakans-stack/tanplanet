# ลายน้ำ tanplanet (โลโก้ขาว + ชื่อ) มุมขวาล่าง · ใช้: python3 watermark.py <in.webp> <out.webp>
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R="/Volumes/My Passport/Projects/tanplanet/"
im=Image.open(sys.argv[1]).convert("RGB"); W,H=im.size
logo=Image.open(R+"tanplanet-sites/myfolio/logo-header.png").convert("RGBA")
lh=max(18,int(W*0.045)); logo=logo.resize((int(logo.width*lh/logo.height),lh),Image.LANCZOS)
a=logo.getchannel("A"); white=Image.new("RGBA",logo.size,(255,255,255,0)); white.putalpha(a)
font=ImageFont.truetype(R+"tools/cover/fonts/IBMPlexSansThai-Bold.ttf",int(lh*0.62))
txt="tanplanet"; tb=font.getbbox(txt); tw,th=tb[2]-tb[0],tb[3]-tb[1]
gap=int(lh*0.25); bw=logo.width+gap+tw; m=int(W*0.035)
x0,y0=W-m-bw,H-m-lh
layer=Image.new("RGBA",im.size,(0,0,0,0)); d=ImageDraw.Draw(layer)
layer.paste(white,(x0,y0),white)
d.text((x0+logo.width+gap,y0+(lh-th)//2-tb[1]),txt,font=font,fill=(255,255,255,255))
alpha=layer.getchannel("A"); sh=Image.new("RGBA",im.size,(0,0,0,0)); sh.putalpha(alpha.point(lambda v:int(v*0.55)).filter(ImageFilter.GaussianBlur(max(2,lh//8))))
out=im.convert("RGBA"); out.alpha_composite(sh,(1,1))
layer.putalpha(alpha.point(lambda v:int(v*0.85))); out.alpha_composite(layer)
out.convert("RGB").save(sys.argv[2],"WEBP",quality=84,method=6)
