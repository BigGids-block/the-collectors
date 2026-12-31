/* Explore: the story map and the deck of moves. Also Sources, How we grade, Research, Connect and Pass.
   index.html calls TCX.init({...helpers and data}) once the library has loaded, then TCX.draw(view, hash)
   from its router. Every count on these pages is worked out here from stories.json and proof.json. */
window.TCX=(()=>{
let T={},S=[],P={},V={},MV=[],BYM={},ready=false;
const $=id=>document.getElementById(id);
const esc=s=>T.esc(s);
const nm=s=>s.brand.replace(/\s*\(.*?\)\s*/g,' ').trim();
const G={4:['On the record','Public records, election results or independent studies'],3:['Seen from outside','Press, researchers or outside data saw the result'],2:['Their own numbers','The brand, its agency or an award entry says so'],1:['No measured result','A good story, but nobody measured what it did']};
const OUT={'$':'Sales, users or money','b':'What people did or believed','v':'Attention only','0':'Nothing measured'};
const TAGS={c:'Costs next to nothing',e:'Names an enemy',w:'Admits a weakness',p:'The public joins in',a:'An act, not an advert',n:'Hides the product'};
const g=s=>(P[s.id]||{}).g||1;
const has=(s,t)=>((P[s.id]||{}).t||'').includes(t);
const pm=n=>`<span class="pm p${n}" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`;
const pmt=n=>`<span class="pmt">${pm(n)}${G[n][0]}</span>`;
const mech=s=>T.TYPELINE[s.type]||s.type;
const plural=(n,a,b)=>`${n} ${n===1?a:(b||a+'s')}`;
const quiet=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const sent=t=>{t=String(t).trim();return /[.!?'"”’]$/.test(t)?t:t+'.'};
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
const xIcon='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const tickI='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

const proofHtml=(s,link=true)=>{const p=P[s.id];if(!p)return '';return `<div class="prf">${pmt(p.g)}<p>${esc(G[p.g][1])}.${p.by==='Nobody'?'':` Recorded by: ${esc(p.by)}.`}</p><dl><div><dt class="y">Safe to say</dt><dd>${esc(sent(p.say))}</dd></div><div><dt class="n">Don't claim</dt><dd>${esc(sent(p.not))}</dd></div></dl>${link?'<a href="#proof">How we grade proof</a>':''}</div>`};
const flip=(s,k)=>{const v=V[s.id];return v?`<div class="flip k-${k}"><s>${esc(v.from)}</s><b>${esc(v.to)}</b></div>`:''};
const stack=L=>{const c=n=>L.filter(s=>g(s)===n).length;return `<div class="stack" role="img" aria-label="${[4,3,2,1].map(n=>`${G[n][0]}: ${c(n)}`).join(', ')}">${[4,3,2,1].map(n=>c(n)?`<i class="s${n}" style="flex:${c(n)}"></i>`:'').join('')}</div>`};
const key=L=>`<div class="key">${[4,3,2,1].map(n=>`<span><i class="s${n}"></i>${G[n][0]}${L?`: ${L.filter(s=>g(s)===n).length}`:''}</span>`).join('')}</div>`;

/* ---------- the map ---------- */
const TW=64,TH=46,CW=72,CH=54;
const COL=['#b8400f','#1559b8','#1b7a37','#8f5b00','#5a3fd6','#0f6b66','#a5265f','#475569','#7a4a2b','#4d6312','#0e6a86'];
const PCOL={4:'#1b7a37',3:'#1559b8',2:'#8f5b00',1:'#5b5a57'};
const PMC={4:'#8ff0b3',3:'#a9ccff',2:'#ffd98a',1:'#d8d5cf'};
const DIMS={
 type:{l:'Mechanism',k:s=>s.type,n:k=>T.TYPELINE[k]||k,other:'sector'},
 sector:{l:'Sector',k:s=>s.sector,n:k=>k,other:'type'},
 era:{l:'Era',k:s=>T.eraOf(s.year),n:k=>(T.ERAS.find(e=>e[0]===k)||[])[1],other:'type',ord:()=>T.ERAS.map(e=>e[0])},
 proof:{l:'Proof',k:s=>String(g(s)),n:k=>G[k][0],other:'type',ord:()=>['4','3','2','1']}};
const BRIEF={'Identity':'Who they become','Rebellion/enemy':'Common enemy','Belonging/tribe':'Tribe','Community lore':'Lore','Underdog':'Underdog','Demystify the complex':'Made simple','Before and after':'Before, after','Curiosity gap':'Curiosity','Hope/optimism':'Hope','Fear/protection':'Fear','Vision/mission':'Mission','Nonprofit & public':'Causes','Food & drink':'Food','Consumer goods':'Goods','Fintech & crypto':'Fintech','Entertainment':'Film, music'};
const groupsOf=dim=>{const D=DIMS[dim],m=new Map();S.forEach(s=>{const k=D.k(s);if(!m.has(k))m.set(k,[]);m.get(k).push(s)});
  let L=[...m].map(([k,list])=>({k,name:D.n(k),list:[...list].sort((a,b)=>g(b)-g(a)||b.year-a.year)}));
  if(D.ord){const o=D.ord();L.sort((a,b)=>o.indexOf(a.k)-o.indexOf(b.k))}else L.sort((a,b)=>b.list.length-a.list.length);
  L.forEach((x,i)=>x.c=dim==='proof'?PCOL[x.k]:COL[i%COL.length]);return L};
/* Every tile sits on one shared grid, strongest proof nearest its label. Groups never touch. */
const layout=(dim,W,H,small)=>{const L=groupsOf(dim),ord=!!DIMS[dim].ord,asp=W/H;let k=.6,out;
  const c=document.createElement('canvas').getContext('2d');c.font=`600 ${small?11.5:14}px "Inter Tight",sans-serif`;
  L.forEach(G=>G.tag=small&&BRIEF[G.k]||G.name);L.forEach(G=>G.px=c.measureText(G.tag+'  '+G.list.length).width+(small?26:36));
  for(let pass=0;pass<3;pass++){
    const blocks=L.map(G=>{const lw=Math.max(1,Math.ceil(G.px/Math.max(k,small?.4:0)/CW)),lh=Math.max(1,Math.ceil((small?24:32)/Math.max(k,small?.4:0)/CH)),R=4+Math.ceil(Math.sqrt(G.list.length)*1.2)+lw;
      const cells=[],cx=(lw-1)/2,cy=(lh-1)/2,sx=ord?1:1.15;
      for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){if(x>=0&&x<lw&&y>=0&&y<lh)continue;cells.push([x,y,Math.hypot((x-cx)*CW/sx,(y-cy)*CH)])}
      cells.sort((a,b)=>a[2]-b[2]||a[1]-b[1]||a[0]-b[0]);
      const t=cells.slice(0,G.list.length),all=t.map(p=>[p[0],p[1]]);for(let y=0;y<lh;y++)for(let x=0;x<lw;x++)all.push([x,y]);
      const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
      return {G,t,all,cx,cy,x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)}});
    let at=[];
    if(ord){let best=null;const tot=blocks.reduce((a,b)=>a+b.x1-b.x0+2,0);
      for(let rows=1;rows<=blocks.length;rows++){const max=Math.max(tot/rows*1.12,...blocks.map(b=>b.x1-b.x0+2));let x=0,y=0,rh=0,row=[],pos=[],w=0;
        const flush=()=>{row.forEach(([i,xx])=>{const b=blocks[i];pos[i]=[xx-b.x0,y-b.y0+Math.floor((rh-(b.y1-b.y0+1))/2)]});y+=rh+1;row=[];rh=0;x=0};
        blocks.forEach((b,i)=>{const bw=b.x1-b.x0+1;if(x&&x+bw>max)flush();row.push([i,x]);x+=bw+1;w=Math.max(w,x);rh=Math.max(rh,b.y1-b.y0+1)});flush();
        const f=Math.min(W/(w*CW),H/(y*CH));if(!best||f>best.f)best={f,pos}}
      at=best.pos}
    else{const occ=new Set(),key=(x,y)=>x*4096+y;blocks.forEach((b,i)=>{let p=null;
        for(let j=0;j<6000;j++){const r=.55*Math.sqrt(j),a=j*2.39996,x=Math.round(r*Math.cos(a)*Math.sqrt(asp)*CH/CW*1.33-b.cx),y=Math.round(r*Math.sin(a)/Math.sqrt(asp)*1.33-b.cy);
          if(b.all.every(c=>!occ.has(key(c[0]+x,c[1]+y)))){p=[x,y];break}}
        p=p||[i*40,200];at[i]=p;b.all.forEach(c=>{for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)occ.add(key(c[0]+p[0]+dx,c[1]+p[1]+dy))})})}
    const pos={},hubs=[];let X0=1e9,X1=-1e9,Y0=1e9,Y1=-1e9;
    blocks.forEach((b,i)=>{const [ox,oy]=at[i];hubs.push({G:b.G,x:(ox+b.cx)*CW,y:(oy+b.cy)*CH});
      b.t.forEach((c,j)=>pos[b.G.list[j].id]=[(c[0]+ox)*CW,(c[1]+oy)*CH,b.G]);
      X0=Math.min(X0,b.x0+ox);X1=Math.max(X1,b.x1+ox);Y0=Math.min(Y0,b.y0+oy);Y1=Math.max(Y1,b.y1+oy)});
    const box={x0:(X0-.5)*CW,x1:(X1+.5)*CW,y0:(Y0-.5)*CH,y1:(Y1+.5)*CH};
    k=Math.min(W/(box.x1-box.x0),H/(box.y1-box.y0));out={pos,hubs,box,k,groups:L}}
  return out};

const M={dim:'type',cam:null,sel:null,hub:null,proof:new Set(),q:'',now:{},L:null,hover:null,on:false};
let cv,cx2,W=0,H=0,raf=0,anim=null,tiles=[],built=false;
const small=()=>W<760;
const wrapCache=new Map();
const wrap=(c,t,w,max,font,id)=>{if(wrapCache.has(id))return wrapCache.get(id);c.font=font;const o=[];let l='';
  for(const x of String(t).split(/\s+/)){const n=l?l+' '+x:x;if(c.measureText(n).width>w&&l){o.push(l);l=x;if(o.length===max)break}else l=n}
  if(o.length<max&&l)o.push(l);else if(o.length===max){let e=o[max-1];while(c.measureText(e+'…').width>w&&e.length>1)e=e.slice(0,-1);o[max-1]=e.replace(/[\s,]+$/,'')+'…'}
  wrapCache.set(id,o);return o};
const FD='"Inter Tight",sans-serif';
const rr=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)};
/* one tile in its own units (64 x 46); what it says depends on how big it is on screen */
const drawTile=(c,s,x,y,k,col,alpha,ring)=>{const px=TW*k;c.save();c.translate(x,y);c.scale(k,k);c.globalAlpha=alpha;
  c.fillStyle=col;rr(c,-TW/2,-TH/2,TW,TH,px>90?3:5);c.fill();
  if(ring){c.lineWidth=2.2/k;c.strokeStyle=ring;rr(c,-TW/2-2/k,-TH/2-2/k,TW+4/k,TH+4/k,5);c.stroke()}
  const n=g(s);c.textAlign='left';c.textBaseline='alphabetic';
  if(px>=18){const w=(TW-12-4.5)/4;for(let i=0;i<4;i++){c.globalAlpha=alpha*(i<n?1:.25);c.fillStyle=i<n?PMC[n]:'#fff';c.fillRect(-TW/2+6+i*(w+1.5),TH/2-7.2,w,2.6)}c.globalAlpha=alpha}
  c.fillStyle='#fff';
  if(px>=190){const v=V[s.id];c.font=`600 4.6px ${FD}`;const yr=String(s.year);const yw=c.measureText(yr).width;c.globalAlpha=alpha*.85;c.fillText(yr,TW/2-6-yw,-TH/2+9);
    const b=wrap(c,nm(s),TW-14-yw,1,`600 4.6px ${FD}`,s.id+'b');c.fillText(b[0],-TW/2+6,-TH/2+9);c.globalAlpha=alpha;
    const f=`600 6.4px ${FD}`,l=wrap(c,v?v.to:s.title,TW-12,3,f,s.id+'t');c.font=f;l.forEach((t,i)=>c.fillText(t,-TW/2+6,-TH/2+17.4+i*7))}
  else if(px>=84){const f=`600 8.4px ${FD}`,l=wrap(c,nm(s),TW-11,2,f,s.id+'n');c.font=f;l.forEach((t,i)=>c.fillText(t,-TW/2+6,-TH/2+12.5+i*9));c.font=`500 6px ${FD}`;c.globalAlpha=alpha*.8;c.fillText(s.year,-TW/2+6,TH/2-11)}
  else if(px>=26){c.font=`600 18px ${FD}`;c.fillText(T.initials(s.brand),-TW/2+6,3)}
  c.restore()};
const passes=s=>(!M.proof.size||M.proof.has(g(s)))&&(!M.q||(s.brand+' '+s.title+' '+s.type+' '+mech(s)+' '+s.sector+' '+s.year).toLowerCase().includes(M.q));
const paint=()=>{raf=0;if(!M.on||!cx2)return;const d=Math.min(2,devicePixelRatio||1),C=M.cam;
  cx2.setTransform(d,0,0,d,0,0);cx2.clearRect(0,0,W,H);
  const ink=getComputedStyle(document.documentElement).getPropertyValue('--ink').trim()||'#eee';
  const X=x=>(x-C.x)*C.k+W/2,Y=y=>(y-C.y)*C.k+H/2;
  const sel=M.sel&&T.BY[M.sel],D=DIMS[M.dim],O=DIMS[D.other];
  const kin=sel?new Set(S.filter(s=>s!==sel&&O.k(s)===O.k(sel)).map(s=>s.id)):null;
  if(sel){const a=M.now[sel.id];cx2.strokeStyle=ink;cx2.globalAlpha=.32;cx2.lineWidth=1.2;
    kin.forEach(id=>{if(!passes(T.BY[id]))return;const b=M.now[id],x1=X(a[0]),y1=Y(a[1]),x2=X(b[0]),y2=Y(b[1]);cx2.beginPath();cx2.moveTo(x1,y1);cx2.quadraticCurveTo((x1+x2)/2+(y2-y1)*.12,(y1+y2)/2-(x2-x1)*.12,x2,y2);cx2.stroke()});cx2.globalAlpha=1}
  for(const s of S){const p=M.now[s.id],x=X(p[0]),y=Y(p[1]),w=TW*C.k,h=TH*C.k;if(x+w/2<0||x-w/2>W||y+h/2<0||y-h/2>H)continue;
    let a=passes(s)?1:.1;if(a===1){if(M.hub&&p[2].k!==M.hub)a=.2;else if(sel&&s!==sel&&!kin.has(s.id))a=.26}
    drawTile(cx2,s,x,y,C.k,p[2].c,a,s===sel?ink:(M.hover===s.id&&a>.15?ink:null))}
  for(const h of M.L.hubs){const e=h.el,w=e.offsetWidth||80;e.style.transform=`translate(${X(h.cx)-w/2}px,${Y(h.cy)-e.offsetHeight/2}px) scale(${Math.min(3,Math.max(1,Math.pow(C.k/M.fit,.7))).toFixed(3)})`;e.classList.toggle('dim',!!((M.hub&&M.hub!==h.G.k)||sel));e.classList.toggle('sel',M.hub===h.G.k)}};
const ask=()=>{if(!raf)raf=requestAnimationFrame(paint)};
const ease=t=>1-Math.pow(1-t,4);
const run=(ms,step,done)=>{if(anim)anim.stop=true;const me=anim={stop:false},t0=performance.now();if(quiet()){step(1);ask();done&&done();return}
  const f=()=>{if(me.stop)return;const t=Math.min(1,(performance.now()-t0)/ms);step(ease(t));ask();if(t<1)requestAnimationFrame(f);else done&&done()};f()};
const pads=()=>small()?{t:112,b:70,l:10,r:10}:{t:78,b:78,l:24,r:24};
const fitCam=L=>{const p=pads(),b=L.box,w=W-p.l-p.r,h=H-p.t-p.b,k=Math.min(w/(b.x1-b.x0),h/(b.y1-b.y0));return {k,x:(b.x0+b.x1)/2-(p.l-p.r)/2/k,y:(b.y0+b.y1)/2-(p.t-p.b)/2/k}};
const kmin=()=>M.fit*.7,kmax=()=>5.2;
const flyTo=(to,ms=650)=>{const a={...M.cam};run(ms,t=>{const k=Math.exp(Math.log(a.k)+(Math.log(to.k)-Math.log(a.k))*t);M.cam={k,x:a.x+(to.x-a.x)*t,y:a.y+(to.y-a.y)*t}})};
const buildHubs=()=>{$('xmHubs').innerHTML='';M.L.hubs.forEach(h=>{const e=document.createElement('button');e.className='hub';e.type='button';e.style.background=h.G.c;e.innerHTML=`${esc(h.G.tag)}<small>${h.G.list.length}</small>`;e.setAttribute('aria-label',`${h.G.name}, ${plural(h.G.list.length,'story','stories')}`);
  e.onclick=()=>openHub(h.G.k);h.el=e;h.cx=h.x;h.cy=h.y;$('xmHubs').append(e)})};
const setDim=(dim,first)=>{M.dim=dim;const p=pads(),L=layout(dim,W-p.l-p.r,H-p.t-p.b,small());
  document.querySelectorAll('#xmGrp button').forEach(b=>{b.classList.toggle('on',b.dataset.d===dim);b.setAttribute('aria-pressed',b.dataset.d===dim)});
  M.L=L;M.hub=null;const to=fitCam(L);M.fit=to.k;buildHubs();
  if(first||!M.cam){S.forEach(s=>{M.now[s.id]=[...L.pos[s.id]]});M.cam=to;ask();return}
  const a={...M.cam},from={};S.forEach(s=>from[s.id]=M.now[s.id]);const mid=S.map(s=>[s.id,from[s.id],L.pos[s.id]]);
  $('xmHubs').style.opacity=0;setTimeout(()=>$('xmHubs').style.opacity=1,420);
  run(850,t=>{mid.forEach(([id,f,q])=>M.now[id]=[f[0]+(q[0]-f[0])*t,f[1]+(q[1]-f[1])*t,t>.35?q[2]:f[2]]);M.cam={k:a.k+(to.k-a.k)*t,x:a.x+(to.x-a.x)*t,y:a.y+(to.y-a.y)*t}})};
const closeP=()=>{M.sel=M.hub=null;$('xp').hidden=true;ask()};
const panel=h=>{const p=$('xp');p.hidden=true;p.innerHTML=`<button class="icon close" type="button" aria-label="Close">${xIcon}</button>`+h;p.hidden=false;p.scrollTop=0;p.querySelector('.close').onclick=closeP;
  p.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>openStory(b.dataset.s))};
/* keep the thing you picked in the part of the map the panel doesn't cover */
const aim=(x,y,k)=>small()?{k,x,y:y+(H*.27)/k}:{k,x:x+(Math.min(416,W*.4)/2)/k,y};
const li=(s,extra)=>`<button type="button" data-s="${esc(s.id)}"><span><b>${esc(nm(s))}</b> ${s.year}</span>${extra||pm(g(s))}</button>`;
const openStory=id=>{const s=T.BY[id];if(!s)return;M.sel=id;M.hub=null;const p=M.now[id],D=DIMS[M.dim],O=DIMS[D.other];const kin=S.filter(x=>x!==s&&O.k(x)===O.k(s)).length;
  const mine=BYM[id]||[];
  panel(`<p class="by">${esc(nm(s))}, ${s.year}</p><h2>${esc(mech(s))}</h2>${flip(s,COL.indexOf(p[2].c)<0?1:COL.indexOf(p[2].c))}
   <a class="btn dark sm" href="#story-${esc(id)}">Read the story</a>
   <h3>How solid is this?</h3>${proofHtml(s)}
   <h3>${plural(mine.length,'move')} to steal</h3><div class="lst">${mine.map(m=>`<a href="#move-${esc(m.id)}"><span>${esc(m.n)}</span><span aria-hidden="true">→</span></a>`).join('')}</div>
   ${kin?`<p class="muted" style="margin-top:20px;font-size:14px">The lines on the map lead to ${kin===1?'the other story':`the ${kin} other stories`} ${D.other==='type'?`that also ${mech(s).charAt(0).toLowerCase()+mech(s).slice(1)}`:`from ${esc(s.sector.toLowerCase())}`}.</p>`:''}`);
  flyTo(aim(M.L.pos[id][0],M.L.pos[id][1],Math.max(M.cam.k,Math.min(1.5,M.fit*1.8))))};
const openHub=k=>{const h=M.L.hubs.find(x=>x.G.k===k);if(!h)return;if(M.hub===k){closeP();flyTo(fitCam(M.L));return}M.hub=k;M.sel=null;const L=h.G.list;
  const desc=M.dim==='proof'?G[k][1]+'.':M.dim==='type'?(T.TPL.find(t=>t[0].toLowerCase()===k.toLowerCase())||[])[1]||'':M.dim==='sector'?(T.SECT.find(x=>x[0]===k)||[])[2]+'.':'';
  panel(`<p class="by">${plural(L.length,'story','stories')}</p><h2>${esc(h.G.name)}</h2>${desc?`<p style="margin-top:12px">${esc(desc)}</p>`:''}
   ${M.dim!=='proof'?`<h3>How solid the proof is</h3>${stack(L)}${key(L)}`:''}
   ${M.dim==='type'||M.dim==='sector'||M.dim==='proof'?`<button class="btn dark sm" type="button" id="xpCards">See these moves as cards</button>`:''}
   <h3>${M.dim==='proof'?'Newest first':'Strongest proof first'}</h3><div class="lst">${L.map(s=>li(s)).join('')}</div>`);
  const b=$('xpCards');if(b)b.onclick=()=>{Object.assign(C,{q:'',proof:'',mech:'',sector:'',tags:new Set(),hand:0});C[M.dim==='type'?'mech':M.dim]=k;location.hash='explore-cards'};
  const r=L.length>40?1.25:L.length>8?1.9:2.4;flyTo(aim(h.cx,h.cy,Math.max(M.fit,Math.min(1.7,M.fit*r))))};
const hit=(x,y)=>{const C=M.cam,wx=(x-W/2)/C.k+C.x,wy=(y-H/2)/C.k+C.y;const s=S.find(s=>{const p=M.now[s.id];return Math.abs(p[0]-wx)<CW/2&&Math.abs(p[1]-wy)<CH/2});return s&&passes(s)?s:null};
const zoomAt=(x,y,f)=>{if(anim)anim.stop=true;const C=M.cam,k=Math.min(kmax(),Math.max(kmin(),C.k*f));M.cam={k,x:C.x+(x-W/2)*(1/C.k-1/k),y:C.y+(y-H/2)*(1/C.k-1/k)};ask()};
const clampCam=()=>{const b=M.L.box,C=M.cam;C.x=Math.max(b.x0,Math.min(b.x1,C.x));C.y=Math.max(b.y0,Math.min(b.y1,C.y))};
const tip=(s,x,y)=>{const t=$('xmTip');if(!s||TW*M.cam.k>=190){t.hidden=true;return}const v=V[s.id];t.innerHTML=`<b>${esc(nm(s))}, ${s.year}</b><p>${esc(v?v.to:s.title)}</p>${pmt(g(s))}`;t.hidden=false;
  const w=t.offsetWidth,h=t.offsetHeight;t.style.transform=`translate(${Math.min(W-w-10,x+18)}px,${y+h+26>H?y-h-14:y+18}px)`};
const buildMap=()=>{built=true;cv=$('xmC');cx2=cv.getContext('2d');
  $('xmGrp').innerHTML=Object.entries(DIMS).map(([k,d])=>`<button type="button" data-d="${k}">${d.l}</button>`).join('');
  $('xmGrp').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.d===M.dim)return;closeP();setDim(b.dataset.d)};
  $('xmDock').innerHTML=[4,3,2,1].map(n=>`<button class="tgl" type="button" data-g="${n}" aria-pressed="false" title="${G[n][1]}" aria-label="Only show: ${G[n][0]}">${pm(n)}<span class="lbl">${G[n][0]}</span><small>${S.filter(s=>g(s)===n).length}</small></button>`).join('')+'<button class="tgl" type="button" id="xmRnd" aria-label="Surprise me">Surprise<span class="more">&nbsp;me</span></button>';
  $('xmDock').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='xmRnd'){const L=S.filter(s=>passes(s)&&s.id!==M.sel);if(L.length)openStory(L[Math.floor(Math.random()*L.length)].id);return}
    if(!b.dataset.g)return;const n=+b.dataset.g;M.proof.has(n)?M.proof.delete(n):M.proof.add(n);b.setAttribute('aria-pressed',M.proof.has(n));ask()};
  $('xmQ').addEventListener('input',e=>{M.q=e.target.value.trim().toLowerCase();ask()});
  $('xmQ').addEventListener('keydown',e=>{if(e.key==='Enter'){const L=S.filter(passes);if(L.length){const s=L.find(s=>s.brand.toLowerCase().startsWith(M.q))||L[0];M.q=e.target.value='';openStory(s.id)}else T.toast('No story matches that yet')}});
  $('xmIn').onclick=()=>zoomAt(W/2,H/2,1.5);$('xmOut').onclick=()=>zoomAt(W/2,H/2,1/1.5);$('xmFit').onclick=()=>flyTo(fitCam(M.L));
  const pt=new Map();let moved=0,pinch=0;const at=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,at(e));if(pt.size===1)moved=0;pinch=0;if(anim)anim.stop=true;$('xmTip').hidden=true});
  cv.addEventListener('pointermove',e=>{const [x,y]=at(e);
    if(!pt.has(e.pointerId)){if(e.pointerType==='mouse'){const s=hit(x,y),id=s?s.id:null;if(id!==M.hover){M.hover=id;cv.classList.toggle('hit',!!id);ask()}tip(s,x,y)}return}
    const o=pt.get(e.pointerId);pt.set(e.pointerId,[x,y]);
    if(pt.size===1){moved+=Math.hypot(x-o[0],y-o[1]);if(moved>5){cv.classList.add('drag');M.cam.x-=(x-o[0])/M.cam.k;M.cam.y-=(y-o[1])/M.cam.k;clampCam();ask()}}
    else{moved=99;const [a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,d/pinch);pinch=d}});
  const up=e=>{if(!pt.has(e.pointerId))return;pt.delete(e.pointerId);pinch=0;cv.classList.remove('drag');if(e.type==='pointerup'&&!pt.size&&moved<=5){const s=hit(...at(e));if(s)openStory(s.id);else closeP()}};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('pointerleave',()=>{if(M.hover){M.hover=null;ask()}$('xmTip').hidden=true});
  $('xm').addEventListener('wheel',e=>{if(e.target.closest('#xp'))return;e.preventDefault();$('xmTip').hidden=true;const [x,y]=at(e),d=e.deltaMode===1?e.deltaY*18:e.deltaY;zoomAt(x,y,Math.exp(-Math.max(-120,Math.min(120,d))*(e.ctrlKey?.012:.0022)))},{passive:false});
  cv.addEventListener('dblclick',e=>zoomAt(...at(e),1.8));
  $('xm').addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('xp').hidden){closeP();return}if(/INPUT/.test(e.target.tagName))return;const st=80/M.cam.k,m={ArrowLeft:[-st,0],ArrowRight:[st,0],ArrowUp:[0,-st],ArrowDown:[0,st]}[e.key];
    if(m&&!e.target.closest('#xp')){e.preventDefault();M.cam.x+=m[0];M.cam.y+=m[1];clampCam();ask()}else if(e.key==='+'||e.key==='=')zoomAt(W/2,H/2,1.4);else if(e.key==='-')zoomAt(W/2,H/2,1/1.4);else if(e.key==='0')flyTo(fitCam(M.L))});
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(M.on&&size()){const s=M.sel;setDim(M.dim,true);if(s)openStory(s)}},140)});
  new MutationObserver(ask).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{wrapCache.clear();ask()})};
const size=()=>{const r=$('xm').getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);const ch=Math.round(r.width)!==W||Math.round(r.height)!==H;W=Math.round(r.width);H=Math.round(r.height);cv.width=W*d;cv.height=H*d;return ch};
const drawMap=()=>{M.on=true;if(!built)buildMap();const ch=size();if(ch||!M.L)setDim(M.dim,true);else ask()};

/* ---------- the deck ---------- */
const C={q:'',proof:'',mech:'',sector:'',tags:new Set(),hand:0,seed:7};
const HAND=12;
const hash=t=>{let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);h^=h>>>13;h=Math.imul(h,1540483477);return((h^h>>>15)>>>0)/4294967296};
const parse=l=>{const m=l.match(/^([^:]{3,110}?):\s+(.+)$/);return m?[m[1].trim(),cap(m[2].trim())]:[l.replace(/\.$/,''),'']};
/* Newer stories with better proof come up first, and a story shows one move per round, so a hand stays varied. */
const deck=()=>{const q=C.q.toLowerCase();
  return MV.filter(m=>(!C.proof||g(m.s)===+C.proof)&&(!C.mech||m.s.type===C.mech)&&(!C.sector||m.s.sector===C.sector)&&[...C.tags].every(t=>has(m.s,t))&&(!q||(m.n+' '+m.l+' '+m.s.brand+' '+m.s.title+' '+mech(m.s)+' '+m.s.year).toLowerCase().includes(q)))
   .map(m=>[m,((m.i+Math.floor(hash(m.s.id+C.seed)*m.of))%m.of)*10+hash(m.s.id+'/'+C.seed)*3-(m.s.year>=2000?1.6:0)-g(m.s)*.55]).sort((a,b)=>a[1]-b[1]).map(x=>x[0])};
/* a figure from the story's visual summary, short enough to set large */
const fig=s=>{const v=V[s.id];if(!v)return null;for(const e of v.x){let r=null;
   if(e.k==='up')r=[(e.v>0?'+':'−')+Math.abs(e.v)+'%',e.t];else if(e.k==='share')r=[e.v+'%',e.t];else if(e.k==='nums')r=[e.d[0][0],e.d[0][1]];else if(e.k==='bars'){const d=e.d[e.d.length-1];if(/[%$£€×]|\d{3}|million|m$/.test(d[2]))r=[d[2],`${e.t}: ${d[0]}`]}
   if(r&&/\d/.test(r[0])&&r[0].length<=8)return [...r,e.by]}return null};
const kOf=s=>Math.max(0,TYPES.indexOf(s.type))%11;let TYPES=[];
const mvCard=(m,i,wide)=>{const s=m.s,f=wide&&fig(s);const body=`<span class="tp"><span>${esc(mech(s))}</span></span><h3>${esc(m.n)}</h3>${m.l?`<p>${esc(m.l)}</p>`:''}<span class="ft"><span>${esc(nm(s))}, ${s.year}</span><span title="${G[g(s)][0]}">${pm(g(s))}<span class="vh">Proof: ${G[g(s)][0]}</span></span></span>`;
  return f?`<a class="mv wide" style="--i:${i}" href="#move-${esc(m.id)}"><div class="fig k-${kOf(s)}"><b${f[0].length>5?' class="lg"':''}>${esc(f[0])}</b><span>${esc(cap(f[1]).replace(/, about$/,''))}${f[2]?`<br><span style="opacity:.8;font-size:13.5px">${esc(f[2])}</span>`:''}</span></div><div class="bd">${body}</div></a>`:`<a class="mv" style="--i:${i}" href="#move-${esc(m.id)}">${body}</a>`};
const opt=(v,l,c)=>`<option value="${esc(v)}"${v===c?' selected':''}>${esc(l)}</option>`;
let dkBuilt=false;
const drawDeck=()=>{
  if(!dkBuilt){dkBuilt=true;
    $('dkTags').innerHTML=Object.entries(TAGS).map(([k,l])=>`<button class="tgl" type="button" data-t="${k}">${l}</button>`).join('');
    $('dkTags').onclick=e=>{const b=e.target.closest('button');if(!b)return;const t=b.dataset.t;C.tags.has(t)?C.tags.delete(t):C.tags.add(t);C.hand=0;drawDeck()};
    for(const [id,k] of [['dkProof','proof'],['dkMech','mech'],['dkSector','sector']])$(id).onchange=e=>{C[k]=e.target.value;C.hand=0;drawDeck()};
    let t;$('dkQ').oninput=e=>{clearTimeout(t);t=setTimeout(()=>{C.q=e.target.value.trim();C.hand=0;drawDeck()},140)};
    $('dkShuf').onclick=()=>{C.seed=Math.floor(Math.random()*1e6);C.hand=0;drawDeck()};
    $('dkClear').onclick=()=>{Object.assign(C,{q:'',proof:'',mech:'',sector:'',tags:new Set(),hand:0});drawDeck()};
    const deal=d=>{const n=Math.ceil(deck().length/HAND);C.hand=(C.hand+d+n)%n;drawDeck();const y=$('dkBar').getBoundingClientRect().top+scrollY-92;if(scrollY>y)scrollTo({top:y,behavior:quiet()?'auto':'smooth'})};
    ['dkNext','dkNext2'].forEach(i=>$(i).onclick=()=>deal(1));$('dkPrev').onclick=()=>deal(-1)}
  if(document.activeElement!==$('dkQ'))$('dkQ').value=C.q;
  $('dkProof').innerHTML=opt('','Any proof',C.proof)+[4,3,2,1].map(n=>opt(String(n),G[n][0],C.proof)).join('');
  $('dkMech').innerHTML=opt('','Every mechanism',C.mech)+TYPES.map(t=>opt(t,T.TYPELINE[t]||t,C.mech)).join('');
  $('dkSector').innerHTML=opt('','Every sector',C.sector)+T.SECT.filter(x=>S.some(s=>s.sector===x[0])).map(x=>opt(x[0],x[0],C.sector)).join('');
  ['dkProof','dkMech','dkSector'].forEach(i=>$(i).classList.toggle('set',!!$(i).value));
  $('dkTags').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',C.tags.has(b.dataset.t)));
  const L=deck(),n=Math.max(1,Math.ceil(L.length/HAND));C.hand=Math.min(C.hand,n-1);const H=L.slice(C.hand*HAND,(C.hand+1)*HAND);
  /* three wide cards fill a hand of twelve into five clean rows */
  const wide=new Set();if(H.length===HAND&&innerWidth>1000)for(const i of [0,1,4,5,8,9,2,6,10,3,7,11]){if(wide.size<3&&fig(H[i].s)&&![i-1,i+1].some(j=>wide.has(j)))wide.add(i)}
  $('hand').innerHTML=H.map((m,i)=>mvCard(m,i,wide.size===3&&wide.has(i))).join('');
  $('dkCount').textContent=plural(L.length,'move');$('dkHand').textContent=L.length?`Hand ${C.hand+1} of ${n}`:'';
  $('dkNone').hidden=!!L.length;['dkNext','dkNext2','dkPrev'].forEach(i=>$(i).hidden=n<2);$('dkShuf').hidden=L.length<=HAND;
  $('dkClear').hidden=!(C.q||C.proof||C.mech||C.sector||C.tags.size)};

/* ---------- one card, opened ---------- */
const cd=()=>$('cd');let backTo='explore-cards';
const movePrompt=m=>T.applyPrompt(m.s,'').replace('YOUR JOB\n',`THE ONE MOVE I WANT TO USE\n${m.n}${m.l?`: ${m.l}`:''}\nBuild every idea on this move.\n\nYOUR JOB\n`);
const drawMove=id=>{const m=MV.find(x=>x.id===id);if(!m)return false;const s=m.s,v=V[s.id],k=kOf(s),L=deck(),i=L.indexOf(m);
  const prev=i>=0&&L.length>1?L[(i-1+L.length)%L.length]:null,next=i>=0&&L.length>1?L[(i+1)%L.length]:null;
  const kin=MV.filter(x=>x.s!==s&&x.s.type===s.type&&x.i===0).sort((a,b)=>g(b.s)-g(a.s)||b.s.year-a.s.year).slice(0,4);
  const x=v&&v.x.find(e=>e.k!=='time'&&T.vzDraw[e.k]);
  $('cdB').innerHTML=`<div class="cd-t"><span>${esc(mech(s))}</span>${prev?`<a class="btn light sm" href="#move-${esc(prev.id)}" data-step>Previous</a><a class="btn light sm" href="#move-${esc(next.id)}" data-step>Next</a>`:''}<button class="icon" type="button" id="cdX" aria-label="Close">${xIcon}</button></div>
  <div class="cd-b"><h2 id="cdH">${esc(m.n)}</h2>${m.l?`<p class="ls">${esc(m.l)}</p>`:''}
   <div class="cta"><button class="btn dark" type="button" id="cdCopy">Copy as a prompt</button><a class="btn light" target="_blank" rel="noopener" href="${T.toClaude(movePrompt(m))}">Open in Claude ↗</a><a class="btn ghost" href="#story-${esc(s.id)}">Read the full story</a></div>
   <h3>${esc(nm(s))} did it in ${s.year}</h3>
   <div class="two2">${flip(s,k)}${proofHtml(s)}</div>
   ${v?`<dl class="bt3">${['The problem','The move','The result'].map((h,j)=>`<div><dt>${h}</dt><dd>${esc(v.beats[j])}</dd></div>`).join('')}</dl>`:''}
   ${x?`<div class="vz-x">${T.vzDraw[x.k](x)}</div>`:''}
   <h3>More from this story</h3><div class="lst">${(BYM[s.id]||[]).filter(y=>y!==m).map(y=>`<a href="#move-${esc(y.id)}"><span><b>${esc(y.n)}</b></span><span aria-hidden="true">→</span></a>`).join('')}</div>
   ${kin.length?`<h3>Others who ${({'Identity':'sold who people become','Rebellion/enemy':'picked a common enemy','Belonging/tribe':'gave people a tribe','Community lore':'built lore people retell','Underdog':'played the underdog','Demystify the complex':'made the complex obvious','Before and after':'showed the before and after','Curiosity gap':'opened a curiosity gap','Hope/optimism':'sold a hopeful future','Fear/protection':'offered protection from a real fear','Vision/mission':'recruited people into a mission'})[s.type]||'used this mechanism'}</h3><div class="lst">${kin.map(y=>`<a href="#move-${esc(y.id)}"><span><b>${esc(y.n)}</b><br>${esc(nm(y.s))}, ${y.s.year}</span>${pm(g(y.s))}</a>`).join('')}</div>`:''}
  </div>`;
  $('cdX').onclick=()=>cd().close();$('cdCopy').onclick=()=>T.copy(movePrompt(m),'Prompt copied. Add your product, then paste it into Claude or ChatGPT');
  if(!cd().open){cd().showModal();$('cdX').focus({preventScroll:true})}cd().scrollTop=0;document.title=`${m.n} | The Collectors`;return true};

/* ---------- sources ---------- */
const KIND={press:['Press and trade press','Newspapers, broadcasters and the marketing press'],record:['Public records and research','Archives, governments, museums, universities, studies'],brand:['The brand or its agency','Company sites, filings, agency write-ups'],award:['Award entries','Case studies written to win a prize'],ref:['Reference and personal sites','Encyclopedias, wikis, blogs, databases']};
const has2=(h,L)=>L.some(x=>h===x||h.endsWith('.'+x));
const AWARD='oneclub.org dandad.org ipa.co.uk warc.com apaceffie.com effie.cl app.effiecolombia.com effiepakistan.org loeries.com winners.kyoorius.com kyooriuscreative2025.awardsengine.com adsoftheworld.com latinspots.com adstars.org premioseikon.com cartel.agency'.split(' ').filter(x=>x!=='cartel.agency');
const BRAND='cartel.agency wpp.com sign.global discord.com kickstarter.com blog.ethereum.org ethereum.org anthropic.com ramp.com axa.com investors.brinker.com businesswire.com prnewswire.com minesto.com corporate.astro.com.my binance.com ogilvy.com ogilvy.co.za api-docs.deepseek.com openai.com grey.com mla.com.au group.dentsu.com wolfbkk.com coinbase.com ir.mondelezinternational.com itcportal.com mekanism.com tonyschocolonely.com liquiddeath.com uniqlo.com fastretailing.com levistrauss.com philips.co.za ril.com sportengland.org patagonia.com patagoniaworks.com brewdog.com srh.agency tubbybrother.co.uk guinness-storehouse.com sesameworkshop.org absolutad.com unicefusa.org scouts.org.uk salvationarmy.org.uk belurmath.org thebrandgym.com thaipr.net'.split(' ');
const RECORD='archive.org sec.gov archives.gov nixonlibrary.gov marxists.org avalon.law.yale.edu dbnl.org norc.org ipsos.com news.gallup.com nber.org pubmed.ncbi.nlm.nih.gov cambridge.org scielo.br scielo.org.ar nobelprize.org un.org unfpa.org icrc.org unicef.org media.unesco.org parliament.uk api.parliament.uk elysee.fr iwm.org.uk vam.ac.uk rmg.co.uk londonmuseum.org.uk nationalarchives.gov.uk aamarchives.org sahistory.org.za hindawi.org history.go.kr contents.history.go.kr db.history.go.kr encykorea.aks.ac.kr burmalibrary.org millercenter.org jfklibrary.org teachingamericanhistory.org washingtonpapers.org mountvernon.org loa.org amrevmuseum.org thehenryford.org eastman.org declarationproject.org germanhistorydocs.org issafrica.org cpj.org articulo19.org gandhiheritageportal.org solidarnosc.org.pl archives-zoliennes.fr classes.bnf.fr cartlann.org colonialsociety.org frederickdouglasspapersproject.com publications.newberry.org satoshi.nakamotoinstitute.org bitcointalk.org bitcoin.org guinnessworldrecords.com ibiblio.org comminit.com memoricamexico.gob.mx southafrica.net indiasanitationcoalition.org worldjpn.net collectedworksofsriaurobindo.org gsb.stanford.edu tobacco-img.stanford.edu appfigures.com steward-ownership.com cyberleninka.ru dspace.zcu.cz revistas-colaboracion.juridicas.unam.mx contentdm.lib.nccu.edu.tw amdigital.co.uk student-journals.ucl.ac.uk nonviolent-conflict.org editions.covecollective.org ebsco.com asia-archive.si.edu presidentiallibrary.go.ke'.split(' ');
const REF='wikipedia.org wikisource.org medium.com wordpress.com substack.com fulltextarchive.com pressbooks.library.torontomu.ca luminarium.org bible-researcher.com encyclopedia.com en-academic.com victorianweb.org snopes.com wordhistories.net abrahamlincolnonline.org taraross.com markloveshistory.com lostladiesoflit.com chartistcollins.com haitidoi.com tuput.com thesatyashodhak.com vedantavideo.com teachjewishhistory.org khotwacenter.com cyber-lenin.com edgepedia.org china-schul-akademie.de anotherworldarchives.org historyon.co.il trmt.org.uk quartr.com culturagenial.com marionbryan.com jocelynchabanis.com timothyblotz.com selfstorming.com digitalsynopsis.com markhub24.com milkmustachedatabase.com geraldmcconnell.org imvdb.com simonwillison.net kiwanja.net thehistoryoftheweb.com supervillainhq.com digitalvidya.com readthecloud.com research.contrary.com flibbrconsulting.com lemonado.io thedaringcreatives.com linkinbio.news tosavetheworld.ca kafunel.com mzprl.pl riomemorias.com.br struggle.ws clubedecriacao.com.br grandesnomesdapropaganda.com.br briefandbutter.com adtribe.world referee.ad paragraph.com tbpn-digest.vercel.app tbpndigest.com catalogimages.wiley.com con-telegraph.ie'.split(' ').filter(x=>x!=='con-telegraph.ie');
const kindOf=h=>{if(has2(h,AWARD))return 'award';if(has2(h,BRAND))return 'brand';if(has2(h,REF))return 'ref';if(has2(h,RECORD)||/(^|\.)(gov|edu|ac|gob|mil)(\.[a-z]{2})?$/.test(h))return 'record';return 'press'};
let HOSTS=null;const Q={q:'',kind:'',page:0};const PER=20;
const hosts=()=>{if(HOSTS)return HOSTS;const m=new Map();S.forEach(s=>s.src.forEach(x=>{const h=T.host(x.u);if(!h)return;if(!m.has(h))m.set(h,{h,kind:kindOf(h),c:[]});m.get(h).c.push({s,t:x.t,u:x.u})}));return HOSTS=[...m.values()].sort((a,b)=>b.c.length-a.c.length||a.h.localeCompare(b.h))};
let srBuilt=false;
const drawSources=()=>{const A=hosts(),tot=A.reduce((a,x)=>a+x.c.length,0);
  if(!srBuilt){srBuilt=true;$('srLead').textContent=`${tot} links to ${A.length} publications sit behind ${S.length} stories. Pick a kind, or search for a paper, an archive or a brand.`;
    $('srKinds').innerHTML=Object.entries(KIND).map(([k,l])=>`<button type="button" data-k="${k}"><b>${A.filter(x=>x.kind===k).reduce((a,x)=>a+x.c.length,0)}</b><strong>${l[0]}</strong>${l[1]}</button>`).join('');
    $('srKinds').onclick=e=>{const b=e.target.closest('button');if(!b)return;Q.kind=Q.kind===b.dataset.k?'':b.dataset.k;Q.page=0;drawSources()};
    $('srQ').oninput=e=>{Q.q=e.target.value.trim().toLowerCase();Q.page=0;drawSources()};
    const pg=d=>{Q.page+=d;drawSources();$('srTop').scrollIntoView({block:'start'})};$('srP').onclick=()=>pg(-1);$('srN').onclick=()=>pg(1)}
  $('srKinds').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',Q.kind===b.dataset.k));
  const L=A.filter(x=>(!Q.kind||x.kind===Q.kind)&&(!Q.q||x.h.includes(Q.q)||x.c.some(c=>(c.s.brand+' '+c.t).toLowerCase().includes(Q.q))));
  const n=Math.max(1,Math.ceil(L.length/PER));$('srCount').textContent=plural(L.length,'publication');
  $('srT').innerHTML=L.length?`<div class="hd"><span>Publication</span><span>Kind</span><span>Links</span><span>Stories</span><span></span></div>`+L.slice(Q.page*PER,(Q.page+1)*PER).map(x=>`<details><summary><b>${esc(x.h)}</b><span>${KIND[x.kind][0]}</span><span>${x.c.length}</span><span>${new Set(x.c.map(c=>c.s.id)).size}</span><span class="ar" aria-hidden="true">›</span></summary><ul>${x.c.map(c=>`<li><a href="${T.safeUrl(c.u)}" target="_blank" rel="noopener">${esc(c.t)} ↗</a><a href="#story-${esc(c.s.id)}">${esc(nm(c.s))}, ${c.s.year}</a></li>`).join('')}</ul></details>`).join(''):'<div class="none"><h3>No publication matches that.</h3><p>Try a brand name, or a shorter word.</p></div>';
  $('srPg').hidden=n<2;$('srPn').textContent=`Page ${Q.page+1} of ${n}`;$('srP').disabled=!Q.page;$('srN').disabled=Q.page>=n-1};

/* ---------- how we grade ---------- */
const drawProof=()=>{const EX={4:'deepseek-r1-2025',3:'claude-super-bowl-2026',2:'pudgy-penguins-2023',1:'street-bar-kilteely-2026'};
  const LONG={4:'Anyone can check it without asking the brand: a stock market, an election, a law, a court, an archive, or a study by people with nothing to sell.',3:'Someone outside the brand saw it happen: reporters, researchers, app trackers or historians. Good, though they may be repeating some figures they were given.',2:'The brand, its agency or an award entry gives the figure, and nobody outside has checked it. It may well be true. Say whose number it is.',1:'The story is real and sourced, but nobody published what it changed. Steal the craft. Don\'t promise anyone a result.'};
  $('prG').innerHTML=[4,3,2,1].map(n=>{const s=T.BY[EX[n]]&&g(T.BY[EX[n]])===n?T.BY[EX[n]]:S.find(x=>g(x)===n),p=P[s.id];return `<article><div>${pm(n)}<h2>${G[n][0]}</h2><p>${LONG[n]}</p><button class="btn light sm" type="button" data-see="${n}" style="margin-top:20px">See ${plural(S.filter(x=>g(x)===n).length,'story','stories')}</button></div><div class="exm"><p>For example: <a href="#story-${esc(s.id)}" style="text-decoration:underline;text-underline-offset:3px">${esc(nm(s))}, ${s.year}</a></p>${proofHtml(s,false)}</div></article>`}).join('');
  $('prG').onclick=e=>{const b=e.target.closest('[data-see]');if(!b)return;Object.assign(C,{q:'',mech:'',sector:'',tags:new Set(),hand:0,proof:b.dataset.see});location.hash='explore-cards'};
  $('prS').innerHTML=stack(S)+key(S)};

/* ---------- research: every number is counted from the library, live ---------- */
const lk=s=>`<a href="#story-${esc(s.id)}">${esc(nm(s))}, ${s.year}</a>`;
const names=(L,max=99)=>`<p class="names">${L.slice(0,max).map(lk).join(', ')}${L.length>max?` and ${L.length-max} more`:''}</p>`;
const link=(id,t)=>T.BY[id]?`<a class="s" href="#story-${id}">${t}</a>`:t;
const NUM=['No','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'];const num=n=>NUM[n]||String(n);
const pc=(a,b)=>Math.round(a/b*100)+'%';
const outc=(L,o)=>L.filter(s=>P[s.id].o===o);
const bars=(rows,tot)=>rows.map(([l,n])=>`<div class="br"><span>${l}</span><b>${n}</b><i style="width:${n/tot*100}%"></i></div>`).join('');
const limits=`<section id="r-limits"><h2>What this can't tell you</h2><p>The Collectors is a hand-picked library of stories that seemed to work. Campaigns that failed are mostly missing. So these counts can show that something has been done, and how good the evidence is. They can't show how likely it is to work for you.</p><p>Claude, the AI that helps run this library, read each story as it is written here and graded it by the <a class="s" href="#proof">four-step scale</a>. Nobody outside has checked the grades yet. If you think one is wrong, <a class="s" href="https://x.com/_biggids" target="_blank" rel="noopener">tell us</a>.</p></section>`;
const REP={
 'who-says-it-worked':()=>{const M=S.filter(s=>s.year>=2000),c=n=>M.filter(s=>g(s)===n).length,own=c(2)+c(1);
  const er=[['Before 1900',0,1899],['1900 to 1949',1900,1949],['1950 to 1999',1950,1999],['Since 2000',2000,9999]].map(([l,a,b])=>[l,S.filter(s=>s.year>=a&&s.year<=b)]);
  return {big:`${c(4)} of ${M.length}`,cap:'modern stories have a result on the public record',t:'Who says it worked?',d:'Most famous marketing results are the brand marking its own homework.',b:[
  ['short','The short version',`<p class="big">We graded the proof behind ${M.length} brand stories told since 2000. In ${own} of them (${pc(own,M.length)}), the result is the brand's own number, or there is no measured result at all.</p><p>Only ${c(4)} rest on something the public can check: ${M.filter(s=>g(s)===4).map(s=>`<a class="s" href="#story-${s.id}">${esc(nm(s))}</a>`).join(', ')}. Another ${c(3)} were seen by someone outside the brand, usually the press.</p>`],
  ['proof','Modern stories lean on the brand\'s own word',`<p>The stories here from before 2000 are mostly speeches, laws and movements. Those leave public records, and historians to argue over them. Modern campaigns leave award entries.</p>${er.map(([l,L])=>`<div class="erow"><span>${l}</span>${stack(L)}<span>${L.length}</span></div>`).join('')}${key()}`],
  ['counted','What people count',`<p>For the ${M.length} stories since 2000, this is the best result anyone recorded.</p>${bars([[OUT.$,outc(M,'$').length],[OUT.b,outc(M,'b').length],['Views, press or awards only',outc(M,'v').length],[OUT[0],outc(M,'0').length]],M.length)}<p style="margin-top:22px">${num(outc(M,'v').length)} of these stories can show that people watched, and nothing about what they did next.</p>`],
  ['steal','How to use this on your own case study',`<h3>Say who counted</h3><p>"Up 11%, according to an outside app tracker" beats "up 40%" with no name on it. ${link('claude-super-bowl-2026',"Claude's Super Bowl ads")} are easier to believe because the numbers came from someone else.</p><h3>Report what people did</h3><p>Sign-ups, sales, donations, returns. A view is a chance to matter, not proof that you did.</p><h3>Write the "don't claim" line yourself</h3><p>Every story here now carries one. ${link('pudgy-penguins-2023','Pudgy Penguins')} sold a lot of toys, by its own count, and nobody has shown that toy buyers became crypto users. Saying so first makes the rest easier to trust.</p>`]]}},
 'five-rules-checked':()=>{const M=S.filter(s=>s.year>=2000),L=t=>M.filter(s=>has(s,t)),c=L('c'),n=L('n'),w=L('w'),e=L('e'),r=L('r'),v=outc(M,'v'),nv=outc(n,'v').length,rest=M.filter(s=>!has(s,'n')),rv=outc(rest,'v').length;
  const it=(q,vd,b,l)=>`<div class="chk"><h3>${q}</h3><p class="vd">${vd}</p>${b}${names(l)}</div>`;
  return {big:'5 rules',cap:`held up against ${M.length} modern stories`,t:'Five things marketers repeat, checked',d:'Big budgets, clean product shots, no weaknesses, no fights, more views.',b:[
  ['short','The short version',`<p class="big">We took five rules people repeat about marketing and looked for them in ${M.length} stories told since 2000. Two have plenty of exceptions. One is half right. One is about picking the right fight. And one is simply not evidence.</p>`],
  ['rules','The five rules',
   it('"You need a big budget"','Plenty of exceptions',`<p>${num(c.length)} stories spread with next to no paid media. ${outc(c,'$').length} of those recorded sales, users or money, not only attention. What they share is a product, a stunt or a community that gave people something to pass on.</p>`,c)+
   it('"Always show the product"','Half right',`<p>${n.length} stories barely mention what they sell. People watched. But ${nv} of the ${n.length} (${pc(nv,n.length)}) can show attention and nothing more, against ${rv} of the other ${rest.length} (${pc(rv,rest.length)}). If you hide the product, plan how you'll find out whether it sold.</p>`,n)+
   it('"Never admit a weakness"','Plenty of exceptions',`<p>${num(w.length)} stories say something unflattering about themselves, or let people laugh at them, and use it. The flaw does a job each time: it makes the next sentence believable.</p>`,w)+
   it('"Stay out of fights"','Pick the right fight',`<p>${e.length} stories name something to be against, and ${outc(e,'$').length} of them recorded sales, users or money. Only ${r.length} take on a rival by name. The rest fight a habit, a rule or an idea, which gives customers a side to join.</p>`,e)+
   it('"The views prove it worked"','Not evidence',`<p>${v.length} of ${M.length} stories can show reach, press or awards, and nothing about what people did. Some of them may have sold a great deal. Nobody published it.</p>`,v)],
  ['steal','What to do on Monday',`<h3>Spend on the thing people pass on</h3><p>Before you buy media, ask what someone would show a friend.</p><h3>Name the enemy, and make it an idea</h3><p>${link('nubank-2013','Nubank')} went after the way banks treat people. Customers can join that. They can't join a feature comparison.</p><h3>Lead with the flaw that proves your point</h3><p>${link('patagonia-2011','Patagonia')} told people not to buy the jacket, then explained what it costs the planet to make one.</p>`]]}},
 'ai-and-crypto':()=>{const ids='claude-super-bowl-2026 deepseek-r1-2025 sign-2021 genre-ai-kalshi-2025 base-2023 pudgy-penguins-2023 chatgpt-2022 midjourney-2022 coinbase-super-bowl-2022 ethereum-2014 bitcoin-pizza-day-2010 bitcoin-2009'.split(' '),L=ids.map(i=>T.BY[i]).filter(Boolean);
  const pat=(h,p,I)=>`<div class="chk"><h3>${h}</h3><p style="margin-top:10px">${p}</p>${names(I.map(i=>T.BY[i]).filter(Boolean))}</div>`;
  return {big:String(L.length),cap:'AI and crypto stories, read side by side',t:'What the AI and crypto stories that worked have in common',d:'Most of them made the technology smaller, not bigger.',b:[
  ['short','The short version',`<p class="big">We read the ${L.length} AI and crypto stories in the library side by side. Five moves keep coming back, and few of them have anything to do with features.</p>`],
  ['moves','Five moves that repeat',
   pat('They let people watch it work','ChatGPT was a blank box anyone could try. Midjourney put every prompt and picture in a public chat, so newcomers learned by watching. DeepSeek gave the model away. Genre.ai published how it made the ad, failures included.',['chatgpt-2022','midjourney-2022','deepseek-r1-2025','genre-ai-kalshi-2025'])+
   pat('They explain the new thing with an old one','Bitcoin borrowed encryption, which its first readers already trusted. Ethereum called itself the Android of crypto. Base said onchain is the next online. Coinbase used a bouncing logo that viewers remembered from DVD players.',['bitcoin-2009','ethereum-2014','base-2023','coinbase-super-bowl-2022'])+
   pat('They hand people one detail to repeat','Ten thousand bitcoins for two pizzas. Less than $6 million to train. $2,000 and two days. Each fits in one breath. Two of them also need a footnote: the $6 million covers one training run, and the $2,000 covers the AI tools only.',['bitcoin-pizza-day-2010','deepseek-r1-2025','genre-ai-kalshi-2025'])+
   pat("They say what they won't do",'Claude promised no ads. Base launched with no token to bet on. A promise that costs something is easier to believe. It also has to last: by 2025 Base was exploring a token.',['claude-super-bowl-2026','base-2023'])+
   pat('They give members something to be','Sign shines a light on small accounts. Pizza Day belongs to its users, not a company. Pudgy Penguins moved from traders to toys that anyone can love.',['sign-2021','bitcoin-pizza-day-2010','pudgy-penguins-2023'])],
  ['table','All of them, with the proof',`<div class="tw"><table><thead><tr><th>Story</th><th>Mechanism</th><th>Proof</th><th>Don't claim</th></tr></thead><tbody>${L.map(s=>`<tr><td><a class="s" href="#story-${s.id}">${esc(nm(s))}</a><br>${s.year}</td><td>${esc(mech(s))}</td><td>${pm(g(s))}<br>${G[g(s)][0]}</td><td>${esc(sent(P[s.id].not))}</td></tr>`).join('')}</tbody></table></div>`],
  ['weak',"What doesn't hold up",`<p>A token price is not proof that a story worked. Prices move for a hundred reasons. A launch-week spike doesn't show that people stayed either, and few of these stories publish what happened later.</p>`]]}}};
const drawResearch=h=>{const id=h.startsWith('research-')?h.slice(9):'';
  if(!id){$('rsV').innerHTML=`<header class="ph"><div class="wrap"><h1>What ${S.length} stories say when you count them.</h1><p class="lead">Short reports from the library. Every number links back to the stories behind it, so you can check our reading against your own.</p></div></header><section class="wrap pg"><div class="rs">${Object.keys(REP).map((k,i)=>{const r=REP[k]();return `<a class="k-${[1,0,4][i]}" href="#research-${k}"><b style="${r.big.length>4?'font-size:56px':''}">${r.big}</b><span>${r.cap}</span><h2>${r.t}</h2></a>`}).join('')}</div></section>`;document.title='Research | The Collectors';return true}
  if(!REP[id])return false;const r=REP[id]();const toc=[...r.b.map(x=>[x[0],x[1]]),['limits',"What this can't tell you"]];
  const o=Object.keys(REP),nx=o[(o.indexOf(id)+1)%o.length];
  $('rsV').innerHTML=`<header class="ph"><div class="wrap"><a class="crumb" href="#research">← All research</a><h1 style="max-width:900px">${r.t}</h1><p class="lead">${r.d}</p></div></header><div class="wrap pg rp"><div class="toc">${toc.map(x=>`<button type="button" data-to="r-${x[0]}">${x[1]}</button>`).join('')}</div><article>${r.b.map(x=>`<section id="r-${x[0]}"><h2>${x[1]}</h2>${x[2]}</section>`).join('')}${limits}<div class="cta" style="margin-top:48px"><a class="btn dark" href="#research-${nx}">Next: ${REP[nx]().t}</a><button class="btn light" type="button" id="rsL">Copy link</button></div></article></div>`;
  $('rsV').querySelector('.toc').onclick=e=>{const b=e.target.closest('button');if(b)$(b.dataset.to).scrollIntoView({behavior:quiet()?'auto':'smooth'})};
  $('rsL').onclick=()=>T.copy(location.href,'Link copied');document.title=r.t+' | The Collectors';return true};

/* ---------- connect + pass ---------- */
let cnBuilt=false;
const drawConnect=()=>{if(cnBuilt)return;cnBuilt=true;const url='https://readthecollectors.com/mcp';
  $('cnCopy').onclick=()=>T.copy(url,'Link copied. Paste it into Claude or ChatGPT');
  $('cnTabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('cnTabs').querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});$('cnClaude').hidden=b.dataset.c!=='claude';$('cnGpt').hidden=b.dataset.c!=='gpt'};
  $('cnAsks').innerHTML=['Use The Collectors. I sell [what you sell] to [who]. Which three stories should I steal from, and why?','Use The Collectors to find brands that admitted a weakness and won. What could I admit?','Check this case study claim against The Collectors: what is safe to say, and what should I not claim? [paste it]','Use The Collectors to find low-budget stories in my industry, then write my launch post in that shape.'].map(t=>`<button type="button"><b style="font-weight:400">${esc(t)}</b><span>Copy</span></button>`).join('');
  $('cnAsks').onclick=e=>{const b=e.target.closest('button');if(b)T.copy(b.querySelector('b').textContent,'Question copied')}};
let psBuilt=false;
const drawPass=()=>{if(psBuilt)return;psBuilt=true;const li=a=>a.map(t=>`<li>${tickI}<span>${t}</span></li>`).join('');
  $('psFree').innerHTML=li([`All ${S.length} stories, with their sources`,`The map, and all ${MV.length} moves`,'Proof grades and research','The Strategist','The Claude and ChatGPT connector']);
  $('psPaid').innerHTML=li(['A teardown every month: one live startup story, taken apart and rewritten',`The whole deck as a spreadsheet: ${MV.length} moves, proof grades and prompts, ready to sort`,'A say in which stories get researched next','Your name on the founding collectors page, if you want it']);
  $('psForm').addEventListener('submit',e=>{e.preventDefault();window.tcJoin($('psE').value,'pass',$('psM'),e.target)})};

/* ---------- home teaser: the real map, drawn small ---------- */
const drawTeaser=()=>{const c=$('xtC');if(!c)return;const r=c.parentElement.getBoundingClientRect();if(!r.width)return;const d=Math.min(2,devicePixelRatio||1);c.width=r.width*d;c.height=r.height*d;const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);
  const L=layout('type',r.width,r.height,r.width<760),k=L.k*1.55,b=L.box,cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;
  S.forEach(s=>{const p=L.pos[s.id];drawTile(x,s,(p[0]-cx)*k+r.width/2,(p[1]-cy)*k+r.height/2,k,p[2].c,1)});
  x.textBaseline='middle';x.textAlign='center';L.hubs.forEach(h=>{const X=(h.x-cx)*k+r.width/2,Y=(h.y-cy)*k+r.height/2;x.font=`600 14px ${FD}`;const w=x.measureText(h.G.name).width+24;x.fillStyle=h.G.c;rr(x,X-w/2,Y-15,w,30,8);x.fill();x.fillStyle='#fff';x.fillText(h.G.name,X,Y+1)})};
const ranker=()=>{const el=$('ranker');if(!el||!Object.keys(P).length)return;
  el.innerHTML=[4,3,2].map(n=>{const L=S.filter(s=>g(s)===n&&s.year>=1997).sort((a,b)=>b.year-a.year).slice(0,4);return `<div><h3 style="display:flex;align-items:center;gap:10px">${pm(n)}${G[n][0]}</h3><ol>${L.map((s,i)=>`<li><a href="#story-${esc(s.id)}" style="grid-template-columns:26px minmax(0,1fr) auto"><span class="ini">${esc(T.initials(s.brand))}</span><span class="nm">${esc(nm(s))}</span><span class="n">${s.year}</span></a></li>`).join('')}</ol></div>`}).join('')};

const VIEWS=new Set(['explore','sources','proof','research','connect','pass']);
return {
 /* which view a hash belongs to, or null when it isn't one of ours */
 view:h=>/^(explore(-cards)?|move-.+)$/.test(h)?'explore':h.startsWith('research')?'research':VIEWS.has(h)?h:null,
 init(t){T=t;S=t.S;P=t.PROOF||{};V=t.VIS||{};MV=[];BYM={};
  S.forEach(s=>{const L=String(s.steal||'').split('\n').filter(x=>x.trim());BYM[s.id]=L.map((l,i)=>{const [n,b]=parse(l);return {id:`${s.id}-${i+1}`,s,i,of:L.length,n,l:b}});MV.push(...BYM[s.id])});
  const c={};S.forEach(s=>c[s.type]=(c[s.type]||0)+1);TYPES=Object.keys(c).sort((a,b)=>c[b]-c[a]);ready=true;
  document.querySelectorAll('[data-n=moves]').forEach(e=>e.textContent=MV.length);document.querySelectorAll('[data-n=stories]').forEach(e=>e.textContent=S.length);
  cd().addEventListener('click',e=>{if(e.target===cd())cd().close()});
  cd().addEventListener('close',()=>{if(location.hash.startsWith('#move-'))location.hash=backTo});
  ranker();
  if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){(document.fonts?document.fonts.ready:Promise.resolve()).then(drawTeaser);io.disconnect()}},{rootMargin:'300px'});if($('xtC'))io.observe($('xtC'))}},
 proofBlock:s=>proofHtml(s),
 /* called on every route change, before the view is shown */
 leave(h){if(!h.startsWith('move-')&&cd().open){cd().close()}if(h!=='explore'&&!h.startsWith('move-'))M.on=false;if(TCX.view(h)!=='explore')delete document.body.dataset.x},
 /* called after the view is visible; false means there is no such page */
 draw(v,h){if(!ready)return true;
  if(v==='explore'){const move=h.startsWith('move-');if(!move)backTo=h;const cards=backTo!=='explore';
   $('xm').hidden=cards;$('dk').hidden=!cards;document.body.dataset.x=cards?'cards':'map';
   document.querySelectorAll('.xsw a').forEach(a=>{const on=(a.getAttribute('href')==='#explore')===!cards;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
   document.title='Explore | The Collectors';
   if(!cards)drawMap();else if(!move||!$('hand').children.length)drawDeck();
   if(move)return drawMove(h.slice(5));return true}
  if(v==='sources'){drawSources();document.title='Sources | The Collectors'}
  if(v==='proof'){drawProof();document.title='How we grade proof | The Collectors'}
  if(v==='research')return drawResearch(h);
  if(v==='connect'){drawConnect();document.title='Use it in Claude or ChatGPT | The Collectors'}
  if(v==='pass'){drawPass();document.title='The founding pass | The Collectors'}
  return true}};
})();
