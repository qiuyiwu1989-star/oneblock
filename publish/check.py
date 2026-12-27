from pathlib import Path
import json
from urllib.parse import unquote, urlsplit
from html.parser import HTMLParser
root=Path(__file__).resolve().parents[1]/'.cache/site'
class Check(HTMLParser):
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if k not in ('src','href','poster') or not v:continue
            t=urlsplit(v)
            if t.scheme or t.netloc or not t.path:continue
            p=(self.path.parent/unquote(t.path)).resolve()
            if root not in p.parents or not p.is_file():errors.add((str(self.path.relative_to(root)),v))
errors=set()
for f in root.rglob('*.html'):
    c=Check();c.path=f;c.feed(f.read_text())
for f in root.rglob('*'):
    assert f.suffix not in ('.key','.sqlite','.sqlite3','.log','.pem','.command','.py','.cjs','.gguf')
assert not any((root/'publish'/name).exists() for name in ('desk.html','desk.css','desk.js','bus.py','desk.py'))
for row in json.loads((root/'agent.json').read_text())['documents']:
    assert (root/row['url']).is_file() and (root/row['source']).is_file()
assert not errors,sorted(errors)[:50]
print('Public links, Agent index and file boundaries OK')
