"""Reviewed SISS workbook only, local import. Do not retain addresses or identifiers."""
from pathlib import Path
from datetime import datetime
import hashlib
import io
import json
import re

import openpyxl

content=Path('.cache/research/tabla.xlsx').read_bytes()
if hashlib.sha256(content).hexdigest()!='97308a359f036eef086a1035a6b99e62f9021cbf343225e249639af580713911':
    raise ValueError('SISS workbook changed')
sheet=openpyxl.load_workbook(io.BytesIO(content),read_only=True,data_only=True)['Detalle']
towns={'LCON':'Las Condes','LBAR':'Lo Barnechea','VITA':'Vitacura'}
names={'Manganeso total (Mn)':'mn','Arsénico total (As)':'as','Cobre total (Cu)':'cu'}
readings=[]
ids=set()
for i,row in enumerate(sheet.values,1):
    if i==1:
        assert row[5:]==('COMUNA','COMPONENTE','RESULTADO','UNIDAD')
        continue
    ids.add(row[0])
    at=row[2]
    town,metal,value,unit=row[5:]
    assert town in towns and datetime(2026,11,1)<=at<datetime(2026,12,21)
    if metal not in names: continue
    assert unit=='mg/L' and at<datetime(2026,12,20)
    v=str(value).replace(',','.')
    assert re.fullmatch(r'<?\d+(?:\.\d+)?',v),v
    readings.append(dict(town=towns[town],date=at.isoformat(timespec='minutes'),metal=names[metal],
                          op='<' if v.startswith('<') else '=',value=float(v.lstrip('<')),row=i))
assert i==2064 and len(ids)==541 and len(readings)==622
for k,n,expected in [('mn',233,.078),('as',219,.00752),('cu',170,.147)]:
    series=[r for r in readings if r['metal']==k]
    assert len(series)==n and max(r['value'] for r in series if r['op']=='=')==expected
assert sum(r['op']=='<' and r['metal']=='mn' for r in readings)==232
data=dict(source='https://www.siss.gob.cl/589/articles-24075_Tabla.xlsx?ts=1797889586',published='2026-12-21',sheet='Detalle',unit='mg/L',timeZone='America/Santiago',method=None,readings=sorted(readings,key=lambda r:r['date'], reverse=True))
Path('public/data/potable.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
