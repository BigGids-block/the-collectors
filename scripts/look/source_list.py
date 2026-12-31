"""Writes the picture source list (a spreadsheet) from pictures.txt and the built stories. Usage: source_list.py out.xlsx"""
import sys,json,re,os
from openpyxl import Workbook
from openpyxl.styles import Font,Alignment
R=os.path.dirname(os.path.abspath(__file__))+'/../../'
D=json.loads(re.search(r'window\.LOOK=(\[.*?\]);',open(R+'public/look/data.js').read(),re.S).group(1))
P={x[0]:x for x in (l.rstrip('\n').split('|') for l in open(R+'scripts/look/pictures.txt') if l[0]!='#')}
wb=Workbook();w=wb.active;w.title='Pictures';w.append(['Story','Year','What the picture shows','Is it the campaign or moment itself?','Where it came from','Who published it there','Licence','Picture file'])
w2=wb.create_sheet('Words and colour only');w2.append(['Story','Year'])
for o in sorted(D,key=lambda o:o['n'].lower()):
    if not o['img']: w2.append([o['n'],o['y']]);continue
    x=P.get(o['id'])
    if x: w.append([o['n'],o['y'],x[3],'Yes' if x[4].startswith('camp') else 'No, it shows the subject or a related moment',x[5],x[6],x[7],x[1]+'.jpg'])
    else: w.append([o['n'],o['y'],o['cr'],'See the credit','Smithsonian Open Access (si.edu/openaccess)','Smithsonian','CC0, free to use',o['img']+'.jpg'])
for s in wb:
    s.freeze_panes='A2'
    for c in s[1]: c.font=Font(bold=True)
    for r in s.iter_rows(min_row=2):
        for c in r:
            c.alignment=Alignment(wrap_text=True,vertical='top')
            if str(c.value).startswith('https:'): c.hyperlink=c.value;c.font=Font(color='0563C1',underline='single')
    for k,v in zip('ABCDEFGH',[30,8,48,30,46,30,24,28]): s.column_dimensions[k].width=v
wb.save(sys.argv[1]);print(w.max_row-1,w2.max_row-1)
