# Original paper landscape for the header, drawn once at build time.
from PIL import Image, ImageDraw,ImageColor
import numpy as np, random,math
from pathlib import Path
random.seed(82);R=random.uniform
S=3;w=980;h=214
im=Image.new('RGB',(w*S,h*S),'#fffcf5'); d=ImageDraw.Draw(im)
def pt(p):return (round(p[0]*S),round(p[1]*S))
def poly(p,c):d.polygon(list(map(pt,p)),c)
def line(p,c,s=1):d.line(list(map(pt,p)),c,round(s*S))
def disk(x,y,r,c):d.ellipse((*pt((x-r,y-r)),*pt((x+r,y+r))),c)
def ridge(points,c,rough):
    a,b=zip(*points);X=np.arange(981);ys=np.interp(X,a,b)
    for n in (12,27,79,181,650):ys+=np.interp(X,np.linspace(0,980,n),[R(-1,1)*rough*(30/n)**.55 for _ in range(n)])
    poly([(0,214),*zip(X,ys),(980,214)],c);return ys
def pine(x,y,H,c):
    line([(x,y-H),(x,y)],c,max(.5,H*.022))
    for a in range(2,16):
        z=y-H+H*a/18;rad=H*(a+2)*R(.006,.011)
        for sign in [-1,1]:
            b=x+sign*rad*R(.75,1.22);poly([(x,z-H*.13),(b,z),(b-sign*rad*.38,z-H*.01),(b+sign*.3,z+H*.045),(x,z+H*.01)],c)
            for t in range(3):line([(x,z-H*.09),(b+R(-2,2),z+H*R(-.02,.08))],c,.5)
disk(685,74,34,'#f2bf75')
for x,y,r in [(587,62,35),(739,50,24),(664,82,55),(530,91,26),(813,42,30)]:
    for j in range(4):
        u=x+R(-r,r);v=y+R(-3,4);line([(u,v),(u+r*R(.3,1),v)],'#fff9ed',R(.6,2.5))
ridge([(0,150),(393,103),(480,118),(568,77),(645,109),(721,82),(748,86),(829,49),(895,77),(980,39)],'#ecdfc4',3)
ridge([(0,150),(391,100),(451,126),(502,91),(611,130),(694,112),(784,89),(819,113),(952,62),(980,78)],'#d8d9ba',2.5)
y=ridge([(0,130),(363,122),(434,107),(514,130),(610,143),(699,135),(745,124),(826,93),(903,117),(980,78)],'#b8c6ad',2)
for x in range(707,980,2):pine(x,y[x]+3,R(4,10),'#b8c6ad')
y=ridge([(0,149),(391,124),(502,154),(590,149),(678,158),(801,128),(878,101),(980,117)],'#95b098',1.5)
for x in range(785,980,3):pine(x,y[x]+3,R(6,16),'#95b098')
poly([(0,147),(490,147),(609,146),(747,145),(845,145),(980,142),(980,214),(0,214)],'#dce4d4')
for _ in range(240):
    x=R(376,966);v=R(147,214);line([(x,v),(x+R(3,33),v)],random.choice(['#eef1df','#c7d6c9','#f9f4da']),R(.3,1.1))
for _ in range(84):
    x=R(654,708);v=R(147,203); line([(x,v),(x+R(7,26),v)],random.choice(['#fff6d3','#f8e3b8']),R(.5,1.6))
for x,y,r in [(560,51,7),(586,37,9),(611,44,4),(537,58,4)]:line([(x-r,y-r*.45),(x-r*.45,y-r*.4),(x,y),(x+r*.6,y-r*.7),(x+r,y-r*.77)],'#727e66',1.4)
poly([(435,179),(509,157),(569,164),(611,171),(641,174),(615,179)],'#91a381')
for i in range(38):pine(R(480,602),R(169,176),R(13,33),'#91a381')
for j in range(3):
    col=['#79977d','#5c806b','#426751'][j];edge=737+j*26
    base=lambda x: 177+21*j-(x-edge)*.23+4*math.sin(x/22)
    poly([(edge-14,180+21*j),*[(x,base(x)) for x in range(edge,981,2)],(980,220),(edge,220)],col)
    for x in range(edge,982,3+j*2):pine(x,base(x)+6,R(.05,.39)*(x-edge)+R(7,15),col)
for x,top in [(883,77),(921,44),(939,62),(967,21)]:pine(x,193,193-top,'#426751')
for _ in range(145):
    x=R(812,986);y=R(175,216)+max(900-x,0)*.4;line([(x,y+9),(x+2,y)],'#94a67b',1);disk(x+2,y,R(.5,1.8),random.choice(['#fbe0a3','#edf0c7','#e7ac67']))
a=np.array(im).astype(float);rng=np.random.default_rng(8);a+=rng.normal(0,6,(*a.shape[:2],1));t=np.clip((np.arange(w*S)/S-246)/351,0,1);t=t*t*(3-2*t);a=a*t[None,:,None]+np.array([255,252,245])*(1-t[None,:,None]);Image.fromarray(a.clip(0,255).astype('uint8')).resize((1960,428),Image.Resampling.LANCZOS).save(Path(__file__).with_name('hills.webp'),quality=92)
