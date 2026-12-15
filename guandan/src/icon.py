import sys
from PIL import Image, ImageDraw, ImageFont
def make(n, path, pad=0):
    S=512; im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rounded_rectangle([0,0,S-1,S-1], radius=110, fill=(15,42,46,255))
    # two fanned cards
    for ang,col,x in ((-14,(251,248,241,255),150),(12,(255,243,207,255),210)):
        c=Image.new('RGBA',(200,280),(0,0,0,0)); cd=ImageDraw.Draw(c)
        cd.rounded_rectangle([0,0,199,279],radius=22,fill=col,outline=(156,150,134,255),width=4)
        c=c.rotate(ang,expand=True,resample=Image.BICUBIC); im.alpha_composite(c,(x,70))
    f=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',230)
    d.text((S/2,360),'掼',font=f,fill=(233,180,76,255),anchor='mm',stroke_width=8,stroke_fill=(15,42,46,255))
    im.resize((n,n),Image.LANCZOS).save(path)
base=sys.argv[1]
for name,n in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    make(n, f'{base}/app/src/main/res/mipmap-{name}/ic_launcher.png')
make(192, sys.argv[2]+'/icon-192.png'); make(512, sys.argv[2]+'/icon-512.png')
