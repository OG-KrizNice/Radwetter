"""Regenerate Radwetter's downhill bike artwork (requires Pillow only at build time)."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
GREEN = (25, 62, 48, 255)
GOLD = (237, 211, 120, 255)
WHEELS = [(6.1, 18.9), (25.9, 18.9)]
RADIUS = 4.65
WIDTH = 1.9
# Sloping top tube and low rear pivot, plus two separately drawn fork stanchions.
SEGMENTS = [
    [(6.1,18.9),(10.7,11.9),(13.7,18.0),(6.1,18.9)],
    [(10.7,11.9),(20.3,8.5),(13.7,18.0)],
    [(10.7,11.9),(9.1,8.4),(6.6,8.4),(10.6,8.4)],
    [(13.7,18.0),(15.1,20.0),(17.2,20.0)],
    [(19.3,7.3),(25.9,18.9)], [(21.5,7.0),(27.0,16.9)],
    [(19.3,7.3),(21.5,7.0)], [(20.9,10.2),(23.1,9.9)],
    [(20.5,8.4),(18.7,5.3),(23.8,4.0)],
]

def render(size, span, center_y, alpha=None):
    render_size = size * (4 if size <= 192 else 2)
    draw_area = Image.new("RGBA", (render_size, render_size), GREEN)
    if alpha:
        draw_area.putalpha(alpha.resize(draw_area.size, Image.Resampling.LANCZOS))
    pen = ImageDraw.Draw(draw_area)
    factor = render_size / size
    scale = span / 32 * factor
    left = (render_size - 32 * scale) / 2
    top = center_y * factor - 13 * scale
    stroke = round(WIDTH * scale)
    for x, y in WHEELS:
        cx, cy = left + x * scale, top + y * scale
        radius = RADIUS * scale
        pen.ellipse((cx-radius, cy-radius, cx+radius, cy+radius), outline=GOLD, width=stroke)
    radius = stroke / 2
    for route in SEGMENTS:
        points = [(left+x*scale, top+y*scale) for x,y in route]
        pen.line(points, fill=GOLD, width=stroke, joint="curve")
        for x,y in points:
            pen.ellipse((x-radius, y-radius, x+radius, y+radius), fill=GOLD)
    result = draw_area.resize((size, size), Image.Resampling.LANCZOS)
    if alpha:
        result.putalpha(alpha)
    return result

def vector_path():
    second_half = " ".join(
        "M" + " L".join(f"{x:g},{y:g}" for x,y in route) for route in SEGMENTS
    )
    wheels = " ".join(
        f"M{x-RADIUS:g},{y:g} a{RADIUS:g},{RADIUS:g} 0,1 0,{RADIUS*2:g},0 "
        f"a{RADIUS:g},{RADIUS:g} 0,1 0,{-RADIUS*2:g},0" for x,y in WHEELS
    )
    return wheels + " " + second_half

def write_vector(path, size, large=False):
    extent = 108 if large else 32
    draw = (f'<path android:strokeColor="#FFFFFFFF" android:fillColor="#00000000" '
            f'android:strokeLineCap="round" android:strokeLineJoin="round" '
            f'android:strokeWidth="{WIDTH:g}" android:pathData="{vector_path()}" />')
    if large:
        draw = ('<group android:scaleX="1.85" android:scaleY="1.85" '
                'android:translateX="24.4" android:translateY="29.95">'+draw+'</group>')
    path.write_text(f'<vector xmlns:android="http://schemas.android.com/apk/res/android" '
                    f'android:width="{size}dp" android:height="{size}dp" '
                    f'android:viewportWidth="{extent}" android:viewportHeight="{extent}">\n'
                    f'  {draw}\n</vector>\n', encoding='utf-8')

dist = ROOT/'dist'
android = ROOT/'android/res'
large_icon = render(512, 427, 226)
large_icon.save(dist/'icon.png', optimize=True)
large_icon.save(android/'drawable-nodpi/icon.png', optimize=True)
render(192, 160, 84.75).save(dist/'icon-192.png', optimize=True)
render(512, 301, 234).save(dist/'icon-maskable.png', optimize=True)
adaptive = android/'drawable-nodpi/icon_adaptive.png'
with Image.open(adaptive) as old:
    alpha = old.convert('RGBA').getchannel('A')
render(512, 224, 240, alpha).save(adaptive, optimize=True)
large_icon.save(dist/'favicon.ico', sizes=[(i,i) for i in [16,20,24,32,40,48,64,96,128,256]])
write_vector(android/'drawable/ic_bike_mono.xml', 108, True)
write_vector(android/'drawable/ic_widget_bike.xml', 18)
# Keep the inline brand badge and weather section bicycle on the same artwork.
import re
app = dist/'app.js'
source = app.read_text(encoding='utf-8')
markup = '<g transform="scale(.75)"><path d="' + vector_path() + '"/></g>'
updated, matches = re.subn(r"paths\.bike = .*?;\n(?=paths\.settings)",
    lambda _: "paths.bike = '" + markup + "';\n", source, count=1, flags=re.S)
if matches != 1:
    raise SystemExit("Bike path in app.js is missing")
app.write_text(updated, encoding='utf-8')