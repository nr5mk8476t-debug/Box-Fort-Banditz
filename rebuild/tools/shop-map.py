# RB39: the picture of tools/shop-map.ts's numbers. python3 tools/shop-map.py <in.json> <out.png>
import json,sys
from PIL import Image,ImageDraw,ImageFont
c=json.load(open(sys.argv[1])); K=4.6; H=178; W=int(2*H*K); im=Image.new('RGB',(W+640,W),(236,222,190)); d=ImageDraw.Draw(im); F=lambda n,b=True:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),n); T=lambda x,z:((x+H)*K,(H-z)*K)
r=c['ring']
for k,col in ((H,(214,190,140)),(r[1],(196,206,214)),(r[0],(222,204,186))): a,b=T(-k,k),T(k,-k); d.rectangle([a[0],a[1],b[0],b[1]],fill=col)
for q in c['roads']: d.line([T(q['ax'],q['az']),T(q['bx'],q['bz'])],fill=(120,118,122),width=int(q['w']*K*.55))
for p in c['alleys']: d.polygon([T(*q) for q in p],fill=(240,232,200))
for p in c['plots']: d.polygon([T(*q) for q in p['poly']],fill={'landmark':(168,150,186),'green':(170,200,140),'station':(120,140,180)}.get(p['kind'],(186,150,130)),outline=(110,86,76))
for i,(x,z) in enumerate(c['forts']): a,b=T(x,z); d.rectangle([a-34,b-34,a+34,b+34],fill=[(208,52,44),(43,110,190),(47,143,78),(240,190,40)][i],outline=(20,20,20),width=3); d.text((a,b),['NW','NE','SE','SW'][i],fill=(255,255,255),font=F(24),anchor='mm')
col={'low':(200,90,40),'mid':(40,100,190),'high':(150,110,10)}; n=0; L=[]
for s in sorted(c['shops'],key=lambda s:(not s['isNew'],s['tier'],s['name'])):
    n+=1; a,b=T(s['x'],s['z']); R=21 if s['isNew'] else 15; d.ellipse([a-R,b-R,a+R,b+R],fill=col[s['tier']],outline=(255,235,80) if s['isNew'] else (20,20,20),width=5 if s['isNew'] else 2); d.text((a,b),str(n),fill=(255,255,255),font=F(20 if s['isNew'] else 15),anchor='mm'); L.append((n,s))
x0=W+24; d.text((x0,20),'SHOPS YOU CAN WALK INTO',fill=(30,24,28),font=F(26)); d.text((x0,56),'metres on foot from each gate   NW  NE  SE  SW',fill=(60,50,54),font=F(15,False)); y=88
for n,s in L:
    if n==7: y+=16; d.text((x0,y),'already here',fill=(60,50,54),font=F(16)); y+=28
    d.ellipse([x0,y,x0+26,y+26],fill=col[s['tier']]); d.text((x0+13,y+13),str(n),fill=(255,255,255),font=F(13),anchor='mm'); d.text((x0+36,y+13),s['name'],fill=(30,24,28),font=F(17,s['isNew']),anchor='lm')
    for i,w in enumerate(s['walk']): d.text((x0+420+i*50,y+13),str(w),fill=(170,30,30) if w==min(s['walk']) else (60,50,54),font=F(16,w==min(s['walk'])),anchor='mm')
    y+=34
for t,k in (('low-end','low'),('medium','mid'),('high-end','high')): y+=30; d.ellipse([x0,y,x0+22,y+22],fill=col[k]); d.text((x0+34,y+11),t+(' (inner blocks)' if k=='low' else ' (first ring)' if k=='mid' else ' (outer ring)'),fill=(30,24,28),font=F(16,False),anchor='lm')
y+=40; d.text((x0,y),'yellow edge = new in RB39. North is up.',fill=(60,50,54),font=F(15,False)); y+=30; d.text((x0,y),'purple = landmarks (shut), blue = police, green = yards',fill=(60,50,54),font=F(15,False)); a,b=T(c['lorry']['x'],c['lorry']['z']); d.rectangle([a-13,b-9,a+13,b+9],fill=(90,60,40),outline=(20,20,20),width=2); d.text((a,b),'L',fill=(255,255,255),font=F(14),anchor='mm'); d.text((x0,y+26),'L = FELL OFF A LORRY',fill=(60,50,54),font=F(15,False)); im.save(sys.argv[2])
