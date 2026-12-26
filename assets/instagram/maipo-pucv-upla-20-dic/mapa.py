import numpy as np, pyproj
ref=np.array([[343,37],[981,37],[949,629],[350,616]], dtype=float)
ref_out=np.array([[0.,0.],[1.,0.],[1.,1.],[0.,1.]])
rows=[]; target=[]
for (x,y),(u,v) in zip(ref,ref_out):
    rows.append([x,y,1,0,0,0,-u*x,-u*y])
    rows.append([0,0,0,x,y,1,-v*x,-v*y])
    target.extend([u,v])
a,b,c,d,e,f,g,hh=np.linalg.solve(np.array(rows),np.array(target))
def uv(x,y): return ((a*x+b*y+c)/(1+g*x+hh*y),(d*x+e*y+f)/(1+g*x+hh*y))
sx,tx=np.polyfit([uv(x,y)[0] for x,y in [(435,618),(565,621),(695,624),(828,627)]],[250000,260000,270000,280000],1)
sy,ty=np.polyfit([uv(x,y)[1] for x,y in [(975,159),(968,300),(961,437),(952,570)]],[6280000,6270000,6260000,6250000],1)
def utm(x,y):
    u,v=uv(x,y)
    return round(sx*u+tx),round(sy*v+ty)
conv=pyproj.Transformer.from_crs(32719,4326,always_xy=True)
# Cartografía de referencia. Posiciones digitalizadas sobre la figura 1 de la PUCV,
# con sus graduaciones UTM. No son coordenadas de terreno. Relieve, malla S34W072.
# .venv/bin/python assets/instagram/maipo-pucv-upla-20-dic/mapa.py .cache/uni/S34W072.hgt.gz
import gzip, sys, struct, zlib
from pathlib import Path
out=Path(__file__).resolve().parent
w,h=1080,1350
x0,y0,res=247050,6292100,38
with gzip.open(sys.argv[1], 'rb') as data:
    heights=np.frombuffer(data.read(),dtype='>i2').reshape((3601,3601)).astype(float)
Y,X=np.mgrid[:h,:w]
lng,lat=conv.transform(x0+X*res,y0-Y*res)
grid_x=(lng+72)*3600
grid_y=(-33-lat)*3600
ix=grid_x.astype(int)
iy=grid_y.astype(int)
fx=grid_x-ix
fy=grid_y-iy
assert ix.min()>0 and iy.min()>0 and ix.max()<3600 and iy.max()<3600
def interp(j):
    return heights[j,ix]*(1-fx)+heights[j,ix+1]*fx
z=interp(iy)*(1-fy)+interp(iy+1)*fy
def shade(r):
    dx=(np.roll(z,-r,axis=1)-np.roll(z,r,axis=1))/(2*r*res)
    dy=(np.roll(z,-r,axis=0)-np.roll(z,r,axis=0))/(2*r*res)
    return (0.37+1.05*dx+0.82*dy)/np.sqrt(1+dx*dx+dy*dy)
illumination=(shade(1)*0.58+shade(4)*0.30+shade(9)*0.12)
t=np.clip((illumination-0.10)*1.18,0,1)*(0.72+0.28*np.clip(z/400,0,1))
rgb=np.stack([14+95*t,22+107*t,25+113*t],axis=-1)
ocean=(z<0.6)&(X<300)
rgb[ocean]=[13,41,57]
def blob(name,data):
    return struct.pack('!I',len(data))+name+data+struct.pack('!I',zlib.crc32(name+data))
raw=b''.join(b'\0'+r.tobytes() for r in np.clip(rgb,0,255).astype('uint8'))
(out/'relieve-maipo.png').write_bytes(b'\x89PNG\r\n\x1a\n'+blob(b'IHDR',struct.pack('!IIBBBBB',w,h,8,2,0,0,0))+blob(b'IDAT',zlib.compress(raw,9))+blob(b'IEND',b''))
river=[(512,197),(520,201),(532,203),(542,208),(554,218),(560,230),(566,234),(568,240),(574,245),(573,258),(575,274),(585,285),(587,296),(592,300),(598,300),(595,307),(597,321),(601,325),(607,326),(611,335),(614,347),(613,357),(607,363),(605,376),(610,382),(617,385),(623,390),(630,388),(637,393),(632,401),(635,416),(644,424),(650,435),(655,440),(663,432),(673,432),(682,427),(691,426),(706,431),(714,449),(724,443),(739,448),(751,449),(764,452),(775,451),(782,447),(795,445),(792,438),(796,431),(817,418),(825,420),(838,414),(854,413),(858,398),(860,389),(872,385),(873,374),(887,359),(904,352),(916,359),(931,355),(942,358),(962,357)]
places={'M3':(554,218),'M4':(575,274),'M1':(858,398),'M2':(777,430)}
def plot(p):
    east,north=utm(*p)
    return round((east-x0)/res),round((y0-north)/res)
import json
(out/'mapa.json').write_text(json.dumps({'cauce':[plot(p) for p in river], 'puntos':{key:plot(p) for key,p in places.items()}})+'\n')
assert all(plot(places[p]) in list(map(plot,river)) for p in ('M1','M3','M4'))
assert plot(places['M2']) not in list(map(plot,river))
