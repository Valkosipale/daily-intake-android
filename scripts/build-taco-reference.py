"""Build the bundled Finnish Taco Bell reference from pdftotext -layout output."""
import json,re,sys
from pathlib import Path
text=Path(sys.argv[1]).read_text()
rows={}
for line in text.splitlines():
 m=re.match(r'^(.+?)\s{2,}(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?)\s+(\d+(?:[.,]\d+)?)\s*$',line)
 if not m:continue
 name=m[1].strip();v=[float(x.replace(',','.')) for x in m.groups()[1:]]
 rows[name]={'name':name,'grams':v[0],'cal':v[1],'protein':v[3],'carbs':v[4],'fat':v[6],'salt':v[8]}
assert len(rows)>=45,len(rows)
ref={'edition':'November 2026','sourcePage':'https://tacobell.fi/menu/','sourceUrl':'https://tacobell.fi/wp-content/uploads/sites/11/2026/11/Ravintoarvotaulukko_11-26.pdf','retrieved':'2026-12-02','items':list(rows.values())}
Path('www/taco-reference.json').write_text(json.dumps(ref,ensure_ascii=False,indent=2)+'\n')
print('Taco Bell reference portions:',len(rows))
