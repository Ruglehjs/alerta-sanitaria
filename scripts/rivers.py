"""Small GeoJSON-derived paths. See docs/fuentes.md for OSM attribution and license."""
import json
from collections import Counter
from pathlib import Path
import osmium
from shapely.geometry import LineString, box

basin=box(-70.75,-33.49,-70.18,-33.115)
names=Counter()
paths=[]
for way in osmium.FileProcessor(".cache/stgo.pbf").with_locations().with_filter(osmium.filter.KeyFilter("waterway")):
    if not way.is_way():
        continue
    name=way.tags.get('name','')
    if not any(word in name.lower() for word in ['mapocho','san francisco','yerba loca','el arrayán']):
        continue
    coords=[(n.lon,n.lat) for n in way.nodes if n.location.valid()]
    if len(coords)<2:
        continue
    result=LineString(coords).intersection(basin)
    if result.is_empty:
        continue
    names[name]+=1
    if way.tags.get("waterway") not in ('river','stream'):
        continue
    for part in getattr(result,'geoms',[result]):
        if part.geom_type=='LineString':
            paths.append(dict(name=name,points=[[round(x,5),round(y,5)] for x,y in part.simplify(.00025).coords]))
# Extend the urban extract with the upper basin from the documented Overpass query.
paths=[p for p in paths if p["name"]=="Río Mapocho"]
for way in json.load(open('.cache/waterway.json'))["elements"]:
    name=way["tags"]["name"]
    if name not in ("Río San Francisco", "Estero Yerba Loca"):
        continue
    result=LineString([(p["lon"],p["lat"]) for p in way["geometry"]]).intersection(basin)
    if result.is_empty: continue
    for part in getattr(result,'geoms',[result]):
        if part.geom_type=='LineString':
            paths.append(dict(name=name,points=[[round(x,5),round(y,5)] for x,y in part.simplify(.00025).coords]))
Path('public/geo/rios.json').write_text(json.dumps(paths,separators=(',',':')))
