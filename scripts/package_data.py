"""Build offline JS payloads and a normalized, queryable SQLite catalog from the snapshots."""
import json, sqlite3, csv
from pathlib import Path
R=Path(__file__).resolve().parents[1]
D=R/'data'
W=R/'web'
def read(path):return json.loads((D/path).read_text())
def js(path,key,content):(W/path).write_text('window.'+key+'='+json.dumps(content,ensure_ascii=False,separators=(',',':'))+';\n')
std=read('standard.json');e=read('colors/elements.json')
ld=list(map(json.loads, (D/'ldraw.jsonl').read_text().splitlines()))
meta=read('manifest.json')
# Only verified simple shapes can be placed. Crosswalk checked against LDraw headers and RB descriptions.
allowed='3005 3004 3622 3010 3009 3008 3003 3002 3001 2456 3007 3024 3023b 3623 3710 3666 3460 3022 3021 3020 3795 3034 3031 3032 3035 3958 3036 41539 91405 3070b 3069b 63864 2431 6636 4162 3068b 26603 87079'.split()
cross={i:('3023' if i=='3023b' else i) for i in allowed if e['parts'].get('3023' if i=='3023b' else i)}
with open(R/'scripts/colors/official_checks.csv',encoding='utf8',newline='') as f:
    evidence={r['element_id']:r['url'] for r in csv.DictReader(f)}
js('library.js','LIB',dict(evidence=evidence,std=std,e=e,meta=meta,cross=cross,unit=read('dimensions.json')))
js('catalog.js','CAD',[[r[x] for x in ('id','name','category','kind','cad','ref','author','license')] for r in ld])
db=D/'bricks.sqlite'
tmp=db.with_suffix('.tmp')
if tmp.exists():tmp.unlink()
con=sqlite3.connect(tmp)
con.executescript("""
CREATE TABLE cad(ldraw_id TEXT PRIMARY KEY,name TEXT,category TEXT,record_type TEXT,ref_id TEXT,author TEXT,license TEXT,x_mm REAL,y_mm REAL,z_mm REAL,x_min_ldu REAL,y_min_ldu REAL,z_min_ldu REAL,x_max_ldu REAL,y_max_ldu REAL,z_max_ldu REAL);
CREATE TABLE standard(ldraw_id TEXT PRIMARY KEY REFERENCES cad,family TEXT,width_studs INTEGER,length_studs INTEGER,stack_plates INTEGER,width_ref_mm REAL,length_ref_mm REAL,body_mm REAL,overall_ref_mm REAL,basis TEXT,grooved_side INTEGER,rb_build_id TEXT);
CREATE TABLE colors(rb_color INTEGER PRIMARY KEY,name TEXT,hex TEXT,transparent INTEGER);
CREATE TABLE elements(rb_part TEXT,rb_color INTEGER REFERENCES colors,element_id TEXT,design_id TEXT,rank INTEGER,PRIMARY KEY(rb_part,rb_color,element_id));
CREATE TABLE official_checks(element_id TEXT PRIMARY KEY,url TEXT NOT NULL);
CREATE TABLE measurements(sample_id TEXT PRIMARY KEY NOT NULL,ldraw_id TEXT NOT NULL REFERENCES standard,element_id TEXT,lot TEXT,measured_at TEXT NOT NULL,instrument TEXT NOT NULL,length_mm REAL CHECK(length_mm>0),width_mm REAL CHECK(width_mm>0),body_mm REAL CHECK(body_mm>0),overall_mm REAL CHECK(overall_mm>0),stud_diameter_mm REAL CHECK(stud_diameter_mm>0),notes TEXT);
CREATE TABLE sources(source_id TEXT PRIMARY KEY,url TEXT);
CREATE VIEW palette AS SELECT s.ldraw_id,s.family,e.*,c.name AS color_name FROM standard s JOIN elements e ON e.rb_part=s.rb_build_id JOIN colors c USING(rb_color);
CREATE INDEX by_element ON elements(element_id);
CREATE INDEX by_size ON standard(width_studs,length_studs);
CREATE INDEX by_category ON cad(category);
""")
for r in ld:
    con.execute('INSERT INTO cad VALUES ('+','.join(['?']*16)+')',[r[k] for k in ['id','name','category','kind','ref','author','license']]+sum([r[key] or [None]*3 for key in ['cad','min_ldu','max_ldu']],[]))
for s in std:
    con.execute('INSERT INTO standard VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',[s[k] for k in ['id','family','w','l','plates','width','length','body','total','source','grooved_side']]+[cross.get(s['id'])])
for c,d in e['colors'].items():con.execute('INSERT INTO colors VALUES (?,?,?,?)',(int(c),d['name'],d['hex'],int(d['transparent'])))
for p,colors in e['parts'].items():
    for c,els in colors.items():
        for rank,el in enumerate(els):con.execute('INSERT INTO elements VALUES (?,?,?,?,?)',(p,int(c),el,e.get('designs',{}).get(el),rank+1))
con.executemany('INSERT INTO official_checks VALUES (?,?)',evidence.items())
con.executemany('INSERT INTO sources VALUES (?,?)',list(read('dimensions.json')['sources'].items())+[('ldraw',meta['source']),('rebrickable','https://rebrickable.com/downloads/')])
if db.exists():
    with sqlite3.connect(db) as previous:
        old=previous.execute('SELECT * FROM measurements').fetchall()
        con.executemany('INSERT INTO measurements VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',old)
    previous.close()
if con.execute('PRAGMA foreign_key_check').fetchall():raise ValueError('External IDs not found. Original DB unchanged.')
con.commit()
for t in ['cad','standard','colors','elements','palette']:print(t,con.execute('select count(*) from '+t).fetchone()[0])
print('buildable',len(cross));con.close();tmp.replace(db)
