"""Build separate, minimal, public data layers for the Santiago lookup."""
import json
from pathlib import Path
from collections import defaultdict
import re

import osmium
from shapely.geometry import shape, mapping, Point
from shapely.strtree import STRtree
from shapely import make_valid, union_all
from shapely.ops import polylabel

cache = Path(".cache")
dest = Path("public/geo")
(dest/"streets").mkdir(parents=True,exist_ok=True)


def load(name):
    return json.loads((cache/(name+".json")).read_bytes())["features"]


def write(path, obj):
    (dest/(path+".json")).write_text(json.dumps(obj,ensure_ascii=False,separators=(",",":"),allow_nan=False))


def polys(geom):
    if geom.geom_type == "Polygon":
        yield geom
    elif hasattr(geom, "geoms"):
        for g in geom.geoms:
            yield from polys(g)


def coords(geom, n):
    return [[[[round(x,n),round(y,n)] for x,y in ring] for ring in mapping(p)["coordinates"]] for p in polys(geom)]


def tidy(name):
    return name.strip() if len(name.strip())<6 else name.strip().title()


companies=defaultdict(list)
for item in load("territorios"):
    p=item["properties"]
    assert p["REGION"]==13
    companies[tidy(p["EMPRESA"])].append(make_valid(shape(item["geometry"])))
networks={k:union_all(v) for k,v in companies.items()}
write("water", {k:coords(v,5) for k,v in networks.items()})
zones={}
communes={}
for item in load("dpa"):
    p=item["properties"]
    if int(p["CUT_REG"])!=13:
        continue
    name=p["COMUNA"]
    geom=make_valid(shape(item["geometry"]))
    communes[name]=geom
    # Representative point in the largest part of the serviced area, not a household.
    parts=[(c,geom.intersection(v)) for c,v in networks.items() if geom.intersects(v)]
    covered=union_all([g for _,g in parts])
    main=max(polys(covered if covered.area>0 else geom),key=lambda g:g.area)
    center=polylabel(main,tolerance=0.0004)
    zones[name]=dict(code=int(p["CUT_COM"]), center=[round(center.x,5),round(center.y,5)],
        providers=sorted(c for c,g in parts if g.area>0.000004),
        polygons=coords(geom.simplify(.00022),5))
assert len(zones)==52
dams=[]
for item in load("relaves"):
    p=item["attributes"]
    if p["TIPO_DEPOSITO"]!="TRANQUE DE RELAVE":
        continue
    lon,lat=p["LONGITUD"],p["LATITUD"]
    if -72.5 < lon < -69 and -35.5 < lat < -31.5:
        dams.append(dict(id=p["ID"],name=tidy(p["NOMBRE_INSTALACION"]),town=p["COMUNA"],
            status=tidy(p["ESTADO_INSTALACION_2026"]),point=[round(lon,6),round(lat,6)]))
assert len({d["id"] for d in dams})==len(dams)>=15

print(len(dams),zones["Santiago"]["providers"],flush=True)

index=STRtree(list(communes.values()))
names=list(communes)
streets=defaultdict(lambda:defaultdict(set))
for item in osmium.FileProcessor(cache/"stgo.pbf").with_locations().with_filter(osmium.filter.KeyFilter("addr:housenumber")):
    street=item.tags.get("addr:street")
    number=item.tags.get("addr:housenumber")
    if not street or not re.fullmatch("[0-9]{1,6}",number) or len(street)>80:
        continue
    if item.is_node():
        x,y=item.location.lon,item.location.lat
    elif item.is_way() and len(item.nodes)>1:
        xy=[(n.lon,n.lat) for n in item.nodes if n.location.valid()]
        if not xy:
            continue
        x,y=[sum(vals)/len(xy) for vals in zip(*xy)]
    else:
        continue
    hits=index.query(Point(x,y),predicate="within")
    if len(hits)!=1:
        continue
    code=zones[names[hits[0]]]["code"]
    streets[code][street].add((int(number),round(x*1e5),round(y*1e5)))

for z in zones.values():
    z["indexed"]=z["code"] in streets
write("map",dict(zones=zones,dams=dams))
for old in dest.glob("streets/*.json"):
    if int(old.stem) not in streets:
        old.unlink()
for code,data in streets.items():
    write("streets/"+str(code),{k:sorted(v) for k,v in sorted(data.items())})
print(sum(len(s) for town in streets.values() for s in town.values()),len(streets))
