"""Convert pdftotext -layout output from the cited official Finnish PDF.
Usage: python3 scripts/build-subway-reference.py /tmp/subway-nutrition.txt
Review the recipe note, column order and source URL whenever updating the PDF.
"""
import json, re, sys
from pathlib import Path
rows=[]
for line in Path(sys.argv[1]).read_text().splitlines():
    cells=re.split(r'\s{2,}',line.strip())
    if len(cells)!=22 or not all(re.fullmatch(r'\d+(?:[.,]\d+)?',x) for x in cells[2:]):
        continue
    en,fi=cells[:2];v=[float(x.replace(',','.')) for x in cells[2:]]
    if 'SubPanini' in en: kind='15 cm panini'
    elif 'MINI' in en: kind='10 cm mini sub'
    elif 'Salad' in en: kind='salad'
    elif 'Wrap' in en: kind='wrap'
    elif re.search(r'\bSub\b',en): kind='15 cm sub'
    else: kind='ingredient or snack portion'
    rows.append(dict(id=str(len(rows)),name=fi,english=en,kind=kind,grams=v[0],cal=v[2],fat=v[3],carbs=v[5],fiber=v[7],protein=v[8],salt=v[9]))
if len(rows)<100: raise SystemExit('Unexpected PDF table format; review instead of shipping incomplete data.')
ref=dict(sourceUrl='https://cdn.sanity.io/files/1w9rgnk1/production/e2b67d11b639ecafa69f928badcd4b32ec3e85fe.pdf',sourcePage='https://www.subway.fi/fi/allergeenit',edition='October 2026',checked='2026-12-02',recipeNote='Finnish reference recipe. Create-your-own subs are 15 cm: bread, protein and fresh vegetables. Cheese is included only where named; sauces and extras may need separate entries. Paninis use the published 15 cm recommended recipe. Actual custom orders differ.',items=rows)
Path('www/subway-reference.json').write_text(json.dumps(ref,ensure_ascii=False,indent=2)+'\n')
print('Built',len(rows),'official reference portions')
