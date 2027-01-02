"""Builds the site's data files (site/data.js, moves.json, lib.json, s/, sources.json, templates.json) from stories.json, proof.json and the picture lists. Run it after any change to those."""
import json,re,os,random,shutil,subprocess
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
J=lambda p:json.load(open(R+'/site/'+p))
S={s['id']:s for s in J('stories.json')};V=J('visuals.json');P=J('proof.json')
SI=os.environ.get('SIMPLE_ICONS','/home/user/lab/package/icons')
# id, short name, image, credit, source link key, bg, ink, accent, font, focus
PHOTO=[
('kodak-1888','Kodak','kodak','Original Kodak Camera, serial no. 540. National Museum of American History','#23251f','#efe7cf','#e8b33a','g','50% 45%','kodak'),
('frederick-douglass-s-fourth-of-july-oration-at-corinthian-hall-rochester','Frederick Douglass','douglass','Frederick Douglass, ambrotype, 1850s. National Portrait Gallery','#2a1a0e','#f6dfb8','#e79a3c','g','50% 25%',''),
('henry-dunant-red-cross-1862','The Red Cross','redcross','American Red Cross poster, 1910s, made long after the story. National Museum of American History','#a9bd8b','#1d2413','#c4161c','g','45% 25%',''),
('ford-motor-company-1914','Ford','ford','1926 Ford Model T roadster, built after the story. National Museum of American History','#b9a5b4','#1a1420','#1a1420','s','50% 50%','ford'),
('montgomery-bus-boycott-leaflet-don-t-ride-the-bus-1955','Montgomery bus boycott','parks','Dress sewn by Rosa Parks, 1950s. National Museum of African American History and Culture','#c9a92c','#1c1804','#1c1804','a','50% 20%',''),
('seneca-falls-declaration-of-sentiments-1848','Seneca Falls','stanton','Elizabeth Cady Stanton, one of its authors, painted in the 1880s. National Portrait Gallery','#1b130d','#eadcc4','#c98b4a','g','50% 20%',''),
('the-north-star-1847','The North Star','north','The North Star, 1840s. National Museum of African American History and Culture','#d8ceb0','#221c10','#221c10','g','50% 0%',''),
('olaudah-equiano-s-interesting-narrative-1789','Olaudah Equiano','equiano','Frontispiece from an 1830s edition of his book. National Museum of African American History and Culture','#d9ccbb','#2b211a','#8a3b1c','g','50% 30%',''),
('booker-t-washington-s-atlanta-exposition-address-1895','Booker T. Washington','btw','Booker T. Washington, by C. M. Battey. National Museum of African American History and Culture','#2b2619','#e9e0c3','#c9b26a','s','50% 30%',''),
('abraham-lincoln-s-cooper-union-address-1860','Abraham Lincoln','lincoln','Abraham Lincoln, 1850s. National Portrait Gallery','#5d4440','#fdf1d3','#f4c988','g','50% 25%',''),
('george-washington-s-farewell-address-1796','Washington says goodbye','washington','George Washington, the Lansdowne portrait, 1796. National Portrait Gallery','#43140f','#f7dfc4','#e8a24d','g','60% 20%',''),
('washington-s-newburgh-address-to-the-officers-of-the-army-1783','Washington at Newburgh','newburgh','George Washington, Patriae Pater, 1820s. National Portrait Gallery','#33352f','#ecebdf','#c9c6a8','g','50% 30%',''),
('truman-doctrine-speech-1947','The Truman Doctrine','truman','Harry S. Truman, 1940s. National Portrait Gallery','#302c22','#ece5d0','#d3b770','s','50% 20%',''),
('elizabeth-i-at-tilbury-1588','Elizabeth I at Tilbury','elizabeth','Elizabeth I, engraving, 1610s. National Portrait Gallery','#e3d6bb','#231c12','#8b2f1f','g','50% 20%',''),
('woodrow-wilson-s-fourteen-points-address-1918','The Fourteen Points','wilson','Woodrow Wilson, caricature, 1910s. National Portrait Gallery','#efdcb4','#14110b','#14110b','a','50% 30%',''),
('thomas-jefferson-s-first-inaugural-address-1801','Thomas Jefferson','jefferson','Thomas Jefferson, by Mather Brown, 1786. National Portrait Gallery','#5c1410','#f9e3cd','#f0a35c','g','40% 20%',''),
('martin-luther-and-the-german-reformation-printers-1520','Martin Luther','luther','Portrait of Martin Luther, 1750s. Cooper Hewitt','#1c1e19','#dfe2d2','#9fb08a','e','50% 25%',''),
('join-or-die-1754','Join, or Die','franklin','Benjamin Franklin, who made it. Smithsonian American Art Museum','#26282c','#ece4d8','#cfae84','g','50% 20%',''),
('kennedy-s-cuban-missile-crisis-address-1962','Kennedy on Cuba','kennedy','Kennedy campaign poster, 1960, two years before the speech. National Portrait Gallery','#143c86','#ffffff','#ff5a4f','a','50% 60%',''),
('dig-for-victory-1939','Dig for Victory','garden','An American poster from the same war. National Museum of American History','#1f2f26','#e3d74e','#e3d74e','a','50% 30%',''),
]
TYPE=[
('liquid-death-2018','Liquid Death','Murder Your Thirst','#e8e1cf','#0d0d0d','#a3151a','a',''),
('nike-2018','Nike','Just Do It','#111111','#ffffff','#ff5310','a','nike'),
('think-different-think-different','Apple','Here’s to the crazy ones','#eeeae2','#151515','#151515','e','apple'),
('patagonia-2011','Patagonia','Don’t Buy This Jacket','#1d3f72','#ffffff','#f2a33a','s',''),
('kfc-thailand-2024','KFC Thailand','This is NOT KFC','#d4002a','#ffffff','#ffffff','a','kfc'),
('california-milk-processor-board-1993','Got Milk?','Got Milk?','#ffffff','#0b0b0b','#0b0b0b','e',''),
('nubank-2013','Nubank','','#820ad1','#ffffff','#e6b8ff','s','nubank'),
('duolingo-dead-duo-2025','Duolingo','','#58cc02','#0f2b00','#0f2b00','s','duolingo'),
('claude-super-bowl-2026','Claude','','#d97757','#1b0f0a','#1b0f0a','e','claude'),
('bitcoin-2009','Bitcoin','','#f7931a','#1b1000','#1b1000','s','bitcoin'),
('oatly-2014','Oatly','Like milk, but made for humans','#a8c8d8','#10181c','#10181c','a',''),
('airbnb-2014','Airbnb','','#ff5a5f','#ffffff','#ffffff','s','airbnb'),
('listerine-halitosis-campaign-1925','Listerine','Often a bridesmaid, but never a bride','#e6c8bf','#3a1220','#3a1220','g',''),
('coca-cola-2013','Coca-Cola','','#e61a27','#ffffff','#ffffff','e','cocacola'),
('discord-2015','Discord','Imagine a Place','#5865f2','#ffffff','#ffffff','s','discord'),
('guinness-1929','Guinness','Guinness is Good for You','#1a0f0a','#f1dfb7','#c9a24a','g',''),
('ethereum-2014','Ethereum','','#c9cbe8','#14152b','#14152b','s','ethereum'),
('uniqlo-2003','Uniqlo','','#ff0000','#ffffff','#ffffff','s','uniqlo'),
('absolut-vodka-1979','Absolut','','#0f3fa8','#ffffff','#ffffff','s',''),
('canva-2013','Canva','','#00c4cc','#06262a','#4a0fb5','s',''),
]
def icon(k):
    if not k: return ''
    return re.search(r'<path d="([^"]+)"',open(f'{SI}/{k}.svg').read()).group(1)
def move(l):
    m=re.match(r'^([^:]{3,110}?):\s+(.+)$',l)
    if not m: return [l.rstrip('.'),'']
    b=m.group(2);return [m.group(1),b[0].upper()+b[1:]]
def mk(id,name,img,credit,line,bg,ink,ac,font,pos,ic):
    s=S[id]
    return dict(id=id,n=name,y=s['year'],sec=s['sector'],ty=s['type'],t=s['title'],img=img,cr=credit,line=line or V.get(id,{}).get('to',''),bg=bg,ink=ink,ac=ac,f=font,pos=pos,ic=icon(ic),g=P[id]['g'])
A=[mk(i,n,im,c,'',bg,k,a,f,pos,ic) for i,n,im,c,bg,k,a,f,pos,ic in PHOTO]
B=[mk(i,n,'','',l,bg,k,a,f,'',ic) for i,n,l,bg,k,a,f,ic in TYPE]
out=[]
# the first 40 are chequered over 8 columns so no two pictures or two posters share an edge
for r in range(5):
    for c in range(8): out.append((A if (r+c)%2==0 else B).pop(0))
done={o['id'] for o in out};REST=[]
for l in open(R+'/scripts/look/designs.txt'):
    l=l.rstrip('\n')
    if not l or l[0]=='#': continue
    x=l.split('|')+['']*4
    ids=[i for i in S if i.startswith(x[0]) and i not in done];assert len(ids)==1,(x[0],ids);done.add(ids[0])
    REST.append(mk(ids[0],x[1],x[8],x[9],x[2],x[3],x[4],x[5],x[6],'50% 30%',x[7]))
assert len(done)==len(S)
REST.sort(key=lambda o:-o['y']);out+=REST
# campaign stills and press photos: one line per picture in pictures.txt, which is also the list of sources.
# To take a picture down, delete its line and run this again; the story goes back to words and colour.
O={o['id']:o for o in out};PICS=[]
for l in open(R+'/scripts/look/pictures.txt'):
    if l[0]=='#' or '|' not in l: continue
    x=l.rstrip('\n').split('|');PICS.append(x);O[x[0]].update(img=x[1],pos=x[2],cr=x[3])
    w,h=Image.open(R+f'/site/img/{x[1]}.webp').size
    if h>w*1.05: O[x[0]]['tall']=1 # upright pictures are shown whole on wide screens
for o in out:
    if o['img']: o['wh']=list(Image.open(R+f"/site/img/{o['img']}.webp").size) # look.js uses it to ask for the right size
keep={o['img'] for o in out if o['img']}
for d in('/site/img/','/site/img/s/','/site/img/m/','/site/img/l/'):
    for f in os.listdir(R+d):
        if f.startswith('x-') and f.rsplit('.',1)[0] not in keep: os.remove(R+d+f)
def q(o):
    if isinstance(o,str): return re.sub(r"(^|[\s(\[—/])'",lambda m:m.group(1)+'‘',o,flags=re.M).replace("'",'’') if not o.startswith('http') else o
    if isinstance(o,list): return [q(x) for x in o]
    if isinstance(o,dict): return {k:(v if k in('id','u','ty','ic') else q(v)) for k,v in o.items()}
    return o
# the wall: 15 across, 13 down. The first 40 keep their block in the middle; the rest fill in so that
# neighbours differ in colour and pictures stay apart.
random.seed(7);W,H=15,13;grid={}
for k in range(40): grid[(4+k%8,4+k//8)]=k
free=[(x,y) for y in range(H) for x in range(W) if (x,y) not in grid]
rest=list(range(40,len(out)));random.shuffle(rest)
rgb=lambda h:[int(h[i:i+2],16) for i in(1,3,5)]
def cost(a,b):
    p,r=out[a],out[b];d=sum((m-n)**2 for m,n in zip(rgb(p['bg']),rgb(r['bg'])))**.5
    return max(0,150-d)/50+(4 if p['img'] and r['img'] else 0)+(.5 if p['f']==r['f'] else 0)
nb=lambda c:[((c[0]+dx)%W,(c[1]+dy)%H) for dx,dy in((1,0),(-1,0),(0,1),(0,-1))]
for c,k in zip(free,rest): grid[c]=k
loc=lambda c:sum(cost(grid[c],grid[n]) for n in nb(c))
for _ in range(60000):
    a,b=random.sample(free,2);o=loc(a)+loc(b);grid[a],grid[b]=grid[b],grid[a]
    if loc(a)+loc(b)>o: grid[a],grid[b]=grid[b],grid[a]
wall=[grid[(x,y)] for y in range(H) for x in range(W)]
D=R+'/site/';os.makedirs(D+'s',exist_ok=True)
js=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
light=q(out)
open(D+'data.js','w').write('window.LOOK='+js(light)+';\nwindow.WALL='+js(wall)+';\n')
moves=[]
for o in out:
    s=S[o['id']];v=V.get(o['id'],{});p=P[o['id']];st=[move(l) for l in s['steal'].split('\n') if l.strip()]
    body=dict(brand=s['brandIntro'],fr=v.get('from',''),to=v.get('to',''),beats=v.get('beats',[]),x=v.get('x',[]),ctx=s['context'],story=s['story'],ev=s.get('ev',''),why=s['why'],steal=st,ai=s.get('cryptoAi',''),by=p.get('by',''),say=p['say'],no=p['not'],src=s['src'])
    open(D+'s/'+o['id']+'.json','w').write(js(q(body)))
    moves+=[[o['id'],k]+q(m) for k,m in enumerate(st)]
moves.sort(key=lambda m:m[1])
open(D+'moves.json','w').write(js([[m[0],m[2],m[3]] for m in moves]))
# what the strategist's matcher needs (site/match.js), loaded only on that page
open(D+'lib.json','w').write(js([{k:S[o['id']].get(k,'') for k in('id','brand','year','status','title','sector','type','nsrc','brandIntro','context','cryptoAi','why','steal')} for o in out]))
subprocess.run(['node',R+'/scripts/look/sources.mjs'],check=True)
print(len(out),len(moves),sum(1 for o in out if o['img']),{f:os.path.getsize(D+f) for f in('data.js','moves.json','lib.json','sources.json','templates.json')})
