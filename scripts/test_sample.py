"""Cross-check the local order payload, official evidence, exported parts and picking bags."""
from collections import Counter
from pathlib import Path
import csv, json, sqlite3, subprocess, sys, tempfile
root=Path(__file__).resolve().parents[1]
s=root/'samples'
doc=json.loads((s/'松林小屋.json').read_text())
def read(path):
    with open(path,encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
orders={q['element_id']:q['qty'] for q in doc['bom']}
assert sum(orders.values())==len(doc['parts'])==123 and len(orders)==40
assert orders=={q['elementId']:int(q['quantity']) for q in read(s/'Pick-a-Brick.csv')}
assert orders=={q['element_id']:int(q['qty']) for q in read(s/'备料清单.csv')}
assert orders=={q['element_id']:int(q['qty']) for q in read(root/'data/colors/origin_check.csv')}
with sqlite3.connect(root/'data/bricks.sqlite') as con:
    assert con.execute('pragma integrity_check').fetchone()==('ok',)
    assert not con.execute('pragma foreign_key_check').fetchall()
    assert con.execute('select count(*) from cad where x_mm is not null').fetchone()==(25231,)
    for q in doc['bom']:
        assert con.execute('select element_id,design_id from palette join official_checks using(element_id) where rank=1 and ldraw_id=? and rb_color=?',(q['id'],q['color'])).fetchone()==(q['element_id'],q['design_id'])
def simulate(args,code=0):
    result=subprocess.run([sys.executable,str(root/'scripts/picking.py')]+[str(a) for a in args])
    assert result.returncode==code
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    for short,name in [(False,'模拟拣货'),(True,'缺件拦截')]:
        stock=d/(name+'.csv')
        out=d/(name+'.json')
        simulate(['demo-stock',s/'松林小屋.json','-o',stock]+(['--short-one'] if short else []))
        simulate(['plan',s/'松林小屋.json',stock,'-o',out],int(short))
        res=json.loads(out.read_text())
        assert res==json.loads((s/out.name).read_text()) and not res['dispatch_allowed']
        if short:
            assert not res['tasks'] and res['shortages'][0]['missing']==1
        else:
            bags=Counter()
            for task in res['tasks']:
                for b in task['bags']:bags[(b['step'],task['id'],task['color'])]+=b['qty']
            expected=Counter((i,doc['parts'][k]['id'],doc['parts'][k]['color']) for i,step in enumerate(doc['steps'],1) for k in step)
            assert bags==expected
print('OK · SQLite, 40 element IDs, all 28 bags and shortage block')
