#!/usr/bin/env python3
"""Generate Fire TV app icon and 320x180 launcher banner for Android builds."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

output = Path(__file__).parent / "app/src/main/res/drawable-nodpi"
output.mkdir(parents=True, exist_ok=True)
font_path = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def gradient(size):
    image = Image.new("RGB", size)
    draw = ImageDraw.Draw(image)
    for y in range(size[1]):
        t = y / max(size[1]-1, 1)
        draw.line((0, y, size[0], y), fill=(int(6+9*t), int(24+4*t), int(50-26*t)))
    return image

def mic(draw, x, y, scale):
    fill=(60,224,255); edge=(17,125,238)
    w = 18*scale; h = 32*scale
    draw.rounded_rectangle([x-w, y-h, x+w, y+h], radius=16*scale, fill=fill)
    draw.arc((x-29*scale,y-16*scale,x+29*scale,y+42*scale),0,180,fill=edge,width=max(3,int(6*scale)))
    draw.line([x,y+42*scale,x,y+57*scale],fill=fill,width=max(3,int(5*scale)))
    draw.line([x-16*scale,y+57*scale,x+16*scale,y+57*scale],fill=fill,width=max(3,int(5*scale)))

icon=gradient((512,512))
d=ImageDraw.Draw(icon)
d.rounded_rectangle((26,26,486,486),radius=105,outline=(50,207,247),width=12)
mic(d,256,238,3.6)
icon.save(output/"tv_icon.png",optimize=True)

banner=gradient((320,180))
d=ImageDraw.Draw(banner)
d.rounded_rectangle((6,6,313,173),radius=20,outline=(49,203,249),width=4)
mic(d,64,82,.9)
large=ImageFont.truetype(font_path,27)
small=ImageFont.truetype(font_path,18)
d.text((114,54),"DROP MY",font=large,fill=(255,255,255))
d.text((114,86),"SONG",font=large,fill=(68,218,255))
d.text((114,123),"KARAOKE TV",font=small,fill=(189,220,245))
banner.save(output/"tv_banner.png",optimize=True)
print("Generated",output/"tv_icon.png",output/"tv_banner.png")
