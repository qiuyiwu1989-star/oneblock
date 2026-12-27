"""Extract the surface bounds and headers of the official LDraw library (Python 3.9+ / NumPy)."""
import sys, zipfile, re, hashlib, json, csv
from pathlib import Path
from functools import lru_cache
from collections import Counter
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
D=ROOT/'data'
PARAM=json.loads((D/'dimensions.json').read_text())
source=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'.cache/ldraw.zip'
z=zipfile.ZipFile(source)
paths={p.lower():p for p in z.namelist() if p.lower().endswith('.dat')}
ids=[k[12:-4] for k in paths if re.fullmatch(r'ldraw/parts/[^/]+\.dat',k)]
rect=(ROOT/'scripts/rectangular.txt').read_text().split()
extras=set('4216 4217 2653 6056 88393'.split())
def load(k):
    return z.read(paths[k]).decode('utf-8-sig').replace('\r','')
def field(t,tag):
    m=re.search('^0 +'+tag+r'[ \t]+(.+)',t,re.M|re.I)
    return m[1].strip() if m else ''
def header(k):
    t=load(k)
    name=' '.join(t.split('\n',1)[0][2:].split())
    typ=field(t,'!LDRAW_ORG').split(' UPDATE')[0].replace(' ORIGINAL','')
    cat=field(t,'!CATEGORY') or name.lstrip('~=_|').split()[0]
    ref=''
    if 'Alias' in typ or name.startswith('~Moved to') or 'Physical_Colour' in typ:
        m=re.search(r'^1\s+.*?\s(\S+)\.dat\s*$',t,re.M|re.I)
        if m:ref=m[1].lower()
    return dict(name=name,kind=typ,category=cat,author=field(t,'Author:'),license=field(t,'!LICENSE').split(' :')[0].replace('Licensed under ',''),ref=ref)
# A transformed child bounding box would overestimate a rotated part.
# Expand actual type 3/4 surface vertices. Use regular TEXMAP fallback geometry.
@lru_cache(maxsize=850)
def points(k):
    t=load(k)
    faces=[];chunks=[]
    for line in t.splitlines():
        line=line.lstrip()
        if not line or line[0] not in '134':continue
        fields=line.split()
        if fields[0]=='1':
            file=' '.join(fields[14:]).lower().replace(chr(92),'/')
            child='ldraw/p/'+file
            if child not in paths:child='ldraw/parts/'+file
            xyz=points(child)
            if not len(xyz):continue
            n=np.array(fields[2:14],dtype=float)
            chunks.append(xyz @ n[3:].reshape(3,3).T+n[:3])
        elif fields[0] in ('3','4'):
            faces.extend(fields[2:2+3*int(fields[0])])
    if faces:chunks.append(np.array(faces,dtype=float).reshape(-1,3))
    return np.concatenate(chunks) if chunks else np.empty((0,3))
def measure(i):
    k='ldraw/parts/'+i+'.dat'
    d=header(k)
    d['id']=i
    try:
        xyz=points(k)
        low=xyz.min(axis=0)
        high=xyz.max(axis=0)
        d['cad']=list(np.round((high-low)*PARAM['ldraw']['mm_per_ldu_approx'],4))
        d['min_ldu']=list(np.round(low,5))
        d['max_ldu']=list(np.round(high,5))
    except (ValueError,KeyError) as e:
        d.update(cad=None,min_ldu=None,max_ldu=None,error=str(e))
        print(i,e,flush=True)
    return d
def standard(d):
    i=d['id']
    m=re.match(r'^(Brick|Plate|Tile|Baseplate) (\d+) x (\d+)(?: x ([.\d]+))?',d['name'])
    family=m[1];w,l=sorted(map(int,m.group(2,3)))
    plates=round(3*float(m[4])) if m[4] else 3 if family=='Brick' else 1
    a=dict(id=i,family=family,name=d['name'],w=w,l=l,cad=d['cad'],grooved_side=i in extras)
    p=PARAM['pitch_mm']
    assert np.allclose(sorted(d['cad'][::2]),[w*p,l*p],atol=0.001),d
    if family=='Baseplate':
        return dict(a,plates=None,width=None,length=None,body=None,total=None,source='仅 CAD')
    body=round(plates*PARAM['plate_height_mm'],3)
    stud=family!='Tile'
    assert abs(body+stud*1.6-d['cad'][1])<0.01,d
    return dict(a,plates=plates,width=round(w*p-PARAM['clearance_mm'],3),length=round(l*p-PARAM['clearance_mm'],3),body=body,total=round(body+stud*PARAM['stud_height_mm'],3),source='图纸参考' if i in PARAM['reference_parts'] else '公式估算')
parts={i:measure(i) for i in rect}
std=[standard(d) for d in parts.values()]
std.sort(key=lambda d:('Brick Plate Tile Baseplate'.split().index(d['family']),d['plates'] or 0,d['w'],d['l'],d['id']))
(D/'standard.json').write_text(json.dumps(std,ensure_ascii=False,indent=2)+'\n')
print('标准库',len(std),Counter(d['family'] for d in std),flush=True)
for j,i in enumerate(ids):
    if i not in parts:parts[i]=measure(i)
    if j%2500==0:print(j,flush=True)
(D/'ldraw.jsonl').write_text(''.join(json.dumps(d,ensure_ascii=False)+'\n' for d in parts.values()))
attribution=D/'ldraw';attribution.mkdir(exist_ok=True)
for n in ['CAreadme.txt','CAlicense.txt','CAlicense4.txt']:(attribution/n).write_bytes(z.read('ldraw/'+n))
with open(attribution/'credits.tsv','w',encoding='utf8') as f:
    wr=csv.writer(f,delimiter='\t',lineterminator='\n')
    wr.writerow(['file','author','license','history_contributors'])
    for k in paths:
        t=load(k)
        wr.writerow([paths[k],field(t,'Author:'),field(t,'!LICENSE'),', '.join(sorted(set(re.findall(r'^0 !HISTORY [\d-]+ ([\[{].*?[\]}])',t,re.M))))])
manifest=dict(source='https://library.ldraw.org/library/updates/complete.zip',sha256=hashlib.sha256(source.read_bytes()).hexdigest(),release=max('20'+u[:2]+'-'+u[2:] for u in re.findall(r'Note(\d{4})CA\.txt',' '.join(z.namelist()))),files=len(z.filelist),top_level=len(parts),standard=len(std),families=Counter(d['family'] for d in std),types=Counter(d['kind'] for d in parts.values()),no_cad=[d['id'] for d in parts.values() if d['cad'] is None])
(D/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(manifest)
