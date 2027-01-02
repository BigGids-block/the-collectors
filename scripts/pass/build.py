"""Make the files a Founding Pass buyer downloads, from the live site data.
Run from the repo root: python3 scripts/pass/build.py <out folder>   (needs openpyxl and LibreOffice)"""
import json, sys, csv, re, subprocess, pathlib
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.datavalidation import DataValidation

out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
L = lambda n: json.load(open(f'site/{n}.json', encoding='utf8'))
S, M, P, T = L('stories'), L('moves'), L('proof'), L('templates')
BY = {s['id']: s for s in S}
SITE = 'https://readthecollectors.com/#story-'
GRADE = {4: '4 On the public record', 3: '3 Seen from outside', 2: '2 The brand’s own numbers', 1: '1 No measured result'}  # same words as the site
def year(s):
    y = re.search(r'\d{4}', str(s['year'])); return int(y.group()) if y else s['year']
safe = lambda v: "'" + v if isinstance(v, str) and v[:1] in '=+-@' else v

INK, CREAM, RED, LINE = '0B0B0A', 'F4F1EA', 'C0261C', 'D9D4C8'
head = dict(font=Font(name='Arial', bold=True, color=CREAM, size=11), fill=PatternFill('solid', fgColor=INK), alignment=Alignment(vertical='center', wrap_text=True))
body, rule = Font(name='Arial', size=10.5, color=INK), Border(bottom=Side(style='thin', color=LINE))
wrap = Alignment(vertical='top', wrap_text=True)
def sheet(wb, name, cols, rows, link=None):
    w = wb.create_sheet(name); w.append([c for c, _ in cols]); w.row_dimensions[1].height = 30
    for r in rows: w.append([safe(v) for v in r])
    for i, (_, wd) in enumerate(cols): w.column_dimensions[w.cell(1, i + 1).column_letter].width = wd
    for c in w[1]:
        for k, v in head.items(): setattr(c, k, v)
    for row in w.iter_rows(min_row=2):
        for c in row: c.font, c.alignment, c.border = body, wrap, rule
        for i in link or []:
            c = row[i]
            if c.value: c.hyperlink = c.value; c.font = Font(name='Arial', size=10.5, color=RED, underline='single')
        # row height from the longest wrapped cell, so nothing is cut off in Google Sheets or Numbers
        n = max(sum(-(-max(len(l), 1) * 1.12 // cols[i][1]) for l in str(c.value or '').split('\n')) for i, c in enumerate(row) if i not in (link or []))
        w.row_dimensions[row[0].row].height = min(400, max(20, n * 14 + 8))
    w.freeze_panes = 'B2'; w.auto_filter.ref = w.dimensions; w.sheet_view.showGridLines = False
    return w

wb = Workbook(); a = wb.active; a.title = 'Start here'; a.sheet_view.showGridLines = False
a.column_dimensions['A'].width = 4; a.column_dimensions['B'].width = 100
def put(r, t, size=11, bold=False, h=None, color=INK):
    c = a.cell(r, 2, t); c.font = Font(name='Arial', size=size, bold=bold, color=color); c.alignment = Alignment(wrap_text=True, vertical='top')
    if h: a.row_dimensions[r].height = h
    return c
put(2, 'The Collectors', 26, True, 38)
put(3, f'{len(M)} ideas from {len(S)} stories that made people buy.', 14, h=24)
put(5, 'Type what you’re building in the box below. Every prompt in the Ideas sheet fills itself in.', 12, True, 20)
c = put(6, 'an AI note-taker for doctors', 14, h=34); c.fill = PatternFill('solid', fgColor='FFF3C4'); c.alignment = Alignment(vertical='center', indent=1)
c.border = Border(*[Side(style='medium', color=RED)] * 4)
wb.defined_names['Product'] = DefinedName('Product', attr_text="'Start here'!$B$6")
put(8, 'What’s in each sheet', 12, True, 20)
for i, t in enumerate([f'Ideas: all {len(M)}, one per row. Filter by field, story type, year or proof grade, then copy the prompt into Claude or ChatGPT.',
    f'Stories: all {len(S)}, with what each one proved, what it did not prove, and every source.',
    f'Templates: {len(T)} fill-in shapes, with an empty column for your version.']): put(9 + i, t, h=32)
put(13, 'The proof grade', 12, True, 20)
put(14, 'It answers one question: who, apart from the brand, saw the story work? 4 is on the public record, 3 is seen from outside, 2 is the brand’s own numbers, 1 is no measured result.', h=32)
put(15, 'The grades and ideas are our reading of the sources. Check the source before you quote a number.', h=20)

seen, rows = {}, []
for sid, h, txt in M:
    s, p = BY[sid], P[sid]; seen[sid] = seen.get(sid, 0) + 1
    rows.append([h, txt, s['brand'], year(s), s['sector'], s['type'], GRADE[p['g']], None, SITE + sid, None])
rows.sort(key=lambda r: -r[3])
w = sheet(wb, 'Ideas', [('Idea', 34), ('How to use it', 58), ('Story', 30), ('Year', 8), ('Field', 18), ('Story type', 20), ('Proof', 19), ('Prompt for your product', 62), ('Read the story', 30), ('My notes', 34)], rows, link=[8])
for r in range(2, len(rows) + 2):
    w.cell(r, 8).value = f'="I’m building "&Product&". Help me use one idea from a story that worked."&CHAR(10)&"The story: "&C{r}&", "&D{r}&"."&CHAR(10)&"The idea: "&A{r}&". "&B{r}&CHAR(10)&"Ask me up to three questions first. Then give me three ways to use this idea, one headline for each, and tell me where it would not fit."'
    w.row_dimensions[r].height = max(w.row_dimensions[r].height, 134)
def lines(x): return str(x or '').strip()
sheet(wb, 'Stories', [('Story', 30), ('Year', 8), ('What happened', 46), ('Why it worked', 62), ('Field', 18), ('Story type', 20), ('Proof', 19), ('What it proved', 42), ('What it did not prove', 42), ('Read the story', 30), ('Sources', 90)],
    sorted([[s['brand'], year(s), s['title'], lines(s['why']), s['sector'], s['type'], GRADE[P[s['id']]['g']], P[s['id']]['say'], P[s['id']]['not'], SITE + s['id'], '\n'.join(f"{x['t']}: {x['u']}" for x in s['src'])] for s in S], key=lambda r: -r[1]), link=[9])
sheet(wb, 'Templates', [('Shape', 26), ('When to use it', 50), ('Fill in the brackets', 72), ('Your version', 60)], [[*t, None] for t in T])
for x in wb: x.page_setup.orientation = 'landscape'; x.page_setup.fitToWidth = 1; x.page_setup.fitToHeight = 0; x.sheet_properties.pageSetUpPr.fitToPage = True
f = out / 'the-collectors-782-ideas.xlsx'; tmp = out / 'raw'; tmp.mkdir(exist_ok=True); wb.save(tmp / f.name)
# LibreOffice works out every prompt once, so they show even in previewers that don't run formulas
subprocess.run(['soffice', '--headless', '--convert-to', 'xlsx', '--outdir', str(out), str(tmp / f.name)], check=True, capture_output=True)
(tmp / f.name).unlink(); tmp.rmdir()
with open(out / 'the-collectors-782-ideas.csv', 'w', newline='', encoding='utf-8-sig') as g:
    c = csv.writer(g); c.writerow(['Idea', 'How to use it', 'Story', 'Year', 'Field', 'Story type', 'Proof', 'Read the story'])
    for r in rows: c.writerow([safe(v) for v in r[:7] + [r[8]]])
print(len(rows), 'ideas,', len(S), 'stories,', len(T), 'templates')
