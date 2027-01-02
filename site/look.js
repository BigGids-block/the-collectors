/* The site: home, explore wall, list, story, cards, research, strategist. The quieter pages are in pages.js. */
{
const D=window.LOOK,GRID=window.WALL,R=window.REPORTS,BY=Object.fromEntries(D.map(s=>[s.id,s]));
const $=s=>document.querySelector(s),main=$('#main'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=u=>/^https?:\/\//.test(u)?esc(u):'#';
// the results: who says so sits above each one, and anything past the first two folds away
const LAB=/^((?:Confirmed|Reported|Company|Agency|Independent|Interpretation|Our|What|Reaction|Criticism|Worth|For scale)[^:.]{0,90}):\s+/;
const results=t=>{const L=(t||'').split('\n').filter(Boolean);if(!L.length)return'';const n=2;
  const li=x=>{const m=x.match(LAB),y=m?x.slice(m[0].length):x;return`<li>${m?`<small>${esc(m[1])}</small>`:''}<p>${esc(y.charAt(0).toUpperCase()+y.slice(1))}</p></li>`},ul=a=>`<ul class="res">${a.map(li).join('')}</ul>`;
  return`<section class="sec"><h2>The results</h2><div>${ul(L.slice(0,n))}${n<L.length?`<details class="more"><summary>More on the results</summary>${ul(L.slice(n))}</details>`:''}</div></section>`};
// these lines are written in lower case; on the page they read as sentences
const caps=t=>t.replace(/(^|[.?!]\s+)(['‘"“]?)([a-z])/g,(m,a,q,c)=>a+q+c.toUpperCase()).replace(/\bai\b/g,'AI').replace(/\bi\b(?=[\s'’])/g,'I').replace(/\bbitcoin\b/g,'Bitcoin');
const pr=t=>t.split('\n').filter(Boolean).map(p=>`<p>${esc(p)}</p>`).join('');
const vars=s=>`--b:${s.bg};--i:${s.ink};--a:${s.ac}`;
const logo=s=>s.ic?`<svg class="lg" viewBox="0 0 24 24" aria-hidden="true"><path d="${s.ic}"/></svg>`:'';
/* the longest word and the total length both decide how large a poster line can be */
const fit=(t,f)=>{const w=Math.max(...t.split(/\s+/).map(x=>x.length)),k=f==='a'?1.32:1;return Math.min(25,Math.max(8.5,Math.min(150*k/w,62*k/Math.sqrt(t.length))))};
/* every picture comes in up to four sizes (made by scripts/look/images.py). The browser takes the one that fits: w and h are how large
   the box is on the page, and the picture is wider than its box when it is cropped. Phones have very dense screens, so they ask for a little less */
const W4=[['s/',440],['m/',800],['l/',1080]],img=(s,w,h,x='')=>{const[a,b]=s.wh,sm=Math.min(a,b),set=[...W4.filter(z=>z[1]<sm).map(z=>`img/${z[0]}${s.img}.webp ${Math.round(a*z[1]/sm)}w`),`img/${s.img}.webp ${a}w`],n=`max(${w},${h}*${(a/b).toFixed(3)})`;return `<img src="${set[0].split(' ')[0]}" srcset="${set.join(',')}" sizes="(max-width:820px) calc(.65*${n}),${n}" alt="" draggable="false" style="object-position:${s.pos}" decoding="async" ${x}>`};
const art=(s,tag='span',cls='',w='20vw',h=w)=>`<${tag} class="art ${cls}" style="${vars(s)}">${s.img?img(s,w,h,'loading="lazy"'):`<span class="ps f-${s.f}" style="--z:${fit(s.line,s.f).toFixed(1)}cqw">${esc(s.line)}</span>`}</${tag}>`;
/* library files too big to load up front */
const files={},get=f=>files[f]||(files[f]=fetch(f).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).catch(e=>{delete files[f];throw e}));
const copy=(t,m)=>navigator.clipboard.writeText(t).then(()=>toast(m),()=>toast('Your browser blocked copying.'));
const mem=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,v)}catch(e){}return ''};
const cut=(t,n)=>{t=String(t||'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1).replace(/\s+\S*$/,'')+'…':t};
const claude=t=>'https://claude.ai/new?q='+encodeURIComponent(t);
let stop=[];const later=f=>stop.push(f);
const listen=(t,e,f,o)=>{t.addEventListener(e,f,o);later(()=>t.removeEventListener(e,f,o))};
const theme=(bg,ink,ac)=>{const r=document.documentElement.style;r.setProperty('--bg',bg);r.setProperty('--ink',ink);r.setProperty('--ac',ac||ink);r.setProperty('--tile',bg==='#0b0b0a'||bg==='#ffffff'?'#ff4b1f':ink)};
let tt;const toast=t=>{$('#toast').textContent=t;$('#toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('#toast').classList.remove('on'),2600)};
/* The $29 founding pass is built but hidden. To show it: set PASS to true and put <a href="#pass">Pass $29</a> back in the nav and #menu in index.html. */
const PASS=false;
const foot=`<footer><div class="lk">${[['strategist','AI Strategist'],['templates','Fill-in templates'],['sources','Sources'],['proof','How we grade proof'],['connect','Use it in Claude or ChatGPT'],...(PASS?[['pass','Founding pass']]:[]),['saved','Saved stories'],['submit','Submit a story'],['about','About'],['join','Get one story a week']].map(x=>`<a href="#${x[0]}">${x[1]}</a>`).join('')}</div><p class="w" aria-hidden="true">The <span class="lc">C</span>ollectors</p></footer>`;

/* ---------- home ---------- */
/* clip, still (a frame YouTube itself serves, so it is sharp and matches the clip), name, company, start second, still position */
/* the still shown before each clip plays: a frame of the clip itself in full HD, enlarged, in img/hero. It sits exactly where the clip will be */
const YT=id=>`img/hero/${id}.webp`;
/* video, name, company, second to start at, then: how far to slide it on a phone (in %, so the face is in the narrow slice a phone shows), how far to slide it right on a desktop screen (in vw, 14 at most, so the face is clear of the headline), how long it may run before it cuts to someone else, how many seconds in the founder appears, and where the top sits on a phone when the face is low in the picture (in svh), so the headline is not over the eyes */
const F=[['AKxPIWTQYys','Brian Chesky','Airbnb',196,-7,6,5500,4.6,-27],['BnvoO32JwP8','Sara Blakely','Spanx',180,-3,10],['DcWqzZ3I2cY','Jeff Bezos','Amazon',3945,-18,1],['GUjt0iRJ3eo','Melanie Perkins','Canva',310,-4,13,4500,5.2,-26],['lXLBTBBil2U','Jensen Huang','NVIDIA',240,-1,12],['9m68auPIPRk','Steve Jobs','Apple',2990,-11,4,0,0,-22]];
const place=(e,f)=>e.style.setProperty(window.PHONE?'--x':'--dx',window.PHONE?f[4]+'%':f[5]+'vw')||window.PHONE&&f[8]&&e.style.setProperty('--y',f[8]+'svh');
const ic={next:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',prev:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',pause:'<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',play:'<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>'};
const panel=(id,fs,line)=>{const s=BY[id];return `<a class="pan${s.img?' sh':' po'}" href="#story-${id}" style="${vars(s)};--fs:${fs}vw">${s.img?img(s,'100vw','100svh','class="im" loading="lazy"'):`<span class="poster f-${s.f}">${esc(s.line)}</span>`}<span class="tx"><h2 class="f-${s.f}${/[gpqy]/.test(s.n)&&s.f!=='a'?' dsc':''}">${esc(s.n)}</h2><span class="row"><p>${esc(line)}</p><span class="box" style="--ink:${s.ink};--bg:${s.bg}">Read the story</span></span></span></a>`};
const home=()=>{theme('#0b0b0a','#f4f1ea');const lead=BY['astronomer-gwyneth-paltrow-2025'];
  const pic=D.filter(s=>s.img),nu=pic.filter(s=>s.y>=2024),old=pic.filter(s=>s.y<2024),half=Array.from({length:24},(_,i)=>(i%2?old:nu)[i>>1]),rw=a=>`<div class="rw">${(a.concat(a)).map(s=>art(s,'span','','max(180px,min(21vw,330px))')).join('')}</div>`;
  const early=window.EARLY;window.EARLY=null;if(!early)main.innerHTML='<section class="hero"><div class="reel" id="reel"></div></section>';
  const hero=main.firstElementChild;hero.insertAdjacentHTML('beforeend',`<div class="hbar"><div class="who"><button class="rb" id="pz" type="button" aria-label="Pause the videos">${ic.pause}</button><button class="rb" id="nx" type="button" aria-label="Next founder">${ic.next}</button><span id="who"></span></div><div class="go"><a class="box ai" href="#strategist">Ask the AI Strategist</a><a class="box" href="#explore">Explore the stories</a></div></div><h1 class="f-s"><span>Art is theft.</span><span>So is storytelling.</span></h1><p class="hs">Great products don’t sell themselves. Stories do. Here are ${D.length} that worked, taken apart so you can steal them.</p>`);
  hero.insertAdjacentHTML('afterend',`  <section class="say"><div><h2>After its boss became a global joke on a concert camera, a small data company hired the singer’s ex-wife to talk about data.</h2><dl><div><dt>The story</dt><dd>${lead.n}, ${lead.y}</dd></div><div><dt>How it made people feel</dt><dd>They know that we know, and they’re handling it better than anyone I’ve seen.</dd></div></dl><div class="bt"><a class="box" href="#story-${lead.id}">Read the story</a><a class="box" href="#stories">See all ${D.length}</a></div></div><a class="film" href="#story-${lead.id}" tabindex="-1" aria-hidden="true">${img(lead,innerWidth>820?'45vw':'100vw',innerWidth>820?'100svh':'80vw','loading="lazy"')}</a></section>
  ${panel('claude-super-bowl-2026',22,'ChatGPT was about to show ads. Claude went to the Super Bowl to promise it never would.')}
  ${panel('duolingo-dead-duo-2025',19,'Duolingo killed its own owl, then told millions of people that only their lessons could bring him back.')}
  ${panel('vaseline-kenya-2026',13.6,'A parent holds your face and rubs on the Vaseline, whether you like it or not. This film is about the love in that.')}
  <a class="tease" href="#explore"><span class="rows" aria-hidden="true">${rw(half.slice(0,8))}${rw(half.slice(8,16))}${rw(half.slice(16,24))}</span><span class="ov"><span class="big">Wander the wall</span><span class="box">Open Explore</span></span></a>
  ${PASS?`<section class="psb"><div><h2>Take all 782 ideas to work.</h2><p>One spreadsheet. Type your product once, and a prompt for every idea fills itself in.</p></div><div><b>$29</b><span>One payment, yours to keep</span><a class="box" href="#pass">See the founding pass</a></div></section>`:''}
  ${panel('ramp-kevin-cfo-2025',26,'Ramp put Kevin from The Office in a glass box in Manhattan and had him do expenses by hand.')}
  ${panel('kodak-1888',29,'In 1888 a camera was a job for experts. Then George Eastman wrote eight words, and anyone could take a picture.')}${foot}`);
  /* each clip starts hidden, one ahead of time, so YouTube's own buttons and loading ring are gone before anyone sees it */
  let i=0,run=!still,t,cur=null;const reel=$('#reel'),HOLD=13000,CLEAR=3400;
  const cmd=(c,f,...a)=>{try{c.v.contentWindow.postMessage(JSON.stringify({event:'command',func:f,args:a}),'*')}catch(e){}};
  const make=k=>{const f=F[k],own=k===0&&early&&early.v&&early.v.isConnected,c={k,ready:false,v:own?early.v:CLIP(f[0],f[3]),im:own?early.im:new Image()};if(own)early.v=null;else{c.im.alt='';c.im.src=YT(f[0]);reel.append(c.v)}
    place(c.v,f);place(c.im,f);
    /* keep asking until the player answers, so no time is lost once it starts */
    const ask=setInterval(()=>{if(c.seen||!c.v.isConnected)return clearInterval(ask);try{c.v.contentWindow.postMessage(JSON.stringify({event:'listening',id:f[0],channel:'widget'}),'*')}catch(e){}},200);later(()=>clearInterval(ask));return c};
  let nxt=null;const drop=c=>{if(c){c.v.remove();c.im.remove()}};
  const reveal=c=>{c.v.classList.add('on');clearTimeout(t);if(run)t=setTimeout(step,F[c.k][6]||HOLD);if(!nxt&&run)setTimeout(()=>{if(cur===c&&!nxt&&run&&reel.isConnected)nxt=make((c.k+1)%F.length)},/* a waiting clip keeps running, so start it late enough to show the part that was chosen */Math.max(1500,(F[c.k][6]||HOLD)-6500))};
  const show=()=>{clearTimeout(t);const f=F[i],old=cur;$('#who').innerHTML=`<b>${f[1]}</b><span>${f[2]}</span>`;
    if(!run){drop(old);cur=null;const im=new Image();im.alt='';im.src=YT(f[0]);place(im,f);reel.replaceChildren(im);return}
    if(nxt&&nxt.k===i){cur=nxt;nxt=null}else{drop(nxt);nxt=null;cur=make(i)}
    if(!cur.im.isConnected)reel.prepend(cur.im);if(cur.ready)reveal(cur);setTimeout(()=>drop(old),cur.ready?950:0);if(!cur.ready&&old)drop(old);
    if(!cur.ready)t=setTimeout(step,HOLD+9000)};
  const step=()=>{i=(i+1)%F.length;show()};
  listen(window,'message',e=>{let h='';try{h=new URL(e.origin).hostname}catch(x){}if(!/(^|\.)youtube(-nocookie)?\.com$/.test(h))return;const c=[cur,nxt].find(c=>c&&c.v.contentWindow===e.source);if(!c)return;let d;try{d=JSON.parse(e.data)}catch(x){return}
    const st=d.event==='onStateChange'?d.info:d.info&&d.info.playerState;if(st!==undefined)c.st=st;if(d.info&&d.info.currentTime!==undefined)c.at=d.info.currentTime;if(d.info&&d.info.playbackQuality)c.q=d.info.playbackQuality;if(d.info&&d.info.duration)c.dur=d.info.duration;if(d.info&&d.info.videoLoadedFraction!==undefined)c.got=d.info.videoLoadedFraction;if(st===1)cmd(c,'unloadModule','captions');if(c.seen){/* if the clip stalls, show the still again until it plays */if(c.ready&&c===cur&&run){if(st===2||st===3){c.v.classList.remove('on');clearTimeout(c.bk);if(st===2)cmd(c,'playVideo')}else if(st===1){clearTimeout(c.bk);c.bk=setTimeout(()=>c===cur&&c.v.classList.add('on'),CLEAR)}}return}
    if(st===1){c.seen=true;/* only show a clip that is moving and has a few more seconds loaded: one that stops to load is a black screen with a ring */let was=-1;const up=()=>{if(!c.v.isConnected)return;const ran=c.at-F[c.k][3],more=c.dur&&c.got?c.got*c.dur-c.at:9;if(c.st===1&&was>=0&&c.at>was&&(more>3||ran>8)&&/* YouTube starts soft and sharpens as it goes: wait for HD, but not for ever */(/^h/.test(c.q)||ran>7)&&ran>=(F[c.k][7]||0)){c.ready=true;if(c===cur)reveal(c)}else{was=c.at||0;setTimeout(up,500)}};setTimeout(up,CLEAR-Math.min(500,1000*Math.max(0,(c.at||0)-F[c.k][3])))}});
  $('#nx').onclick=step;
  $('#pz').onclick=()=>{run=!run;$('#pz').innerHTML=run?ic.pause:ic.play;$('#pz').setAttribute('aria-label',run?'Pause the videos':'Play the videos');clearTimeout(t);if(run){if(cur){cmd(cur,'playVideo');t=setTimeout(step,HOLD)}else{reel.innerHTML='';show()}}else{if(cur)cmd(cur,'pauseVideo');drop(nxt);nxt=null}};
  if(!run)$('#pz').innerHTML=ic.play;
  show();later(()=>clearTimeout(t));};

/* ---------- the sentence filter ---------- */
const ABOUT={'Identity':'who people become','Rebellion/enemy':'picking a fight','Belonging/tribe':'belonging','Community lore':'legends people retell','Underdog':'underdogs','Demystify the complex':'making hard things easy','Before and after':'before and after','Curiosity gap':'curiosity','Hope/optimism':'hope','Fear/protection':'fear','Vision/mission':'a mission'};
const fl={ty:'',sec:'',er:'',q:''},ERA={'now':['in the last two years',y=>y>=2025],'web':['since 2000',y=>y>=2000],'tv':['from 1950 to 1999',y=>y>1949&&y<2000],'war':['from 1900 to 1949',y=>y>1899&&y<1950],'old':['before 1900',y=>y<1900]};
const sel=(k,all,opts)=>`<select data-k="${k}" aria-label="${{ty:'What the story is about',sec:'Field',er:'When it was told'}[k]}"><option value="">${all}</option>${opts.map(([v,l])=>`<option value="${esc(v)}"${fl[k]===v?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
const sentence=()=>`Show me stories about ${sel('ty','anything',[...new Set(D.map(s=>s.ty))].map(t=>[t,ABOUT[t]||t]))} from ${sel('sec','any field',[...new Set(D.map(s=>s.sec))].sort().map(x=>[x,x==='Nonprofit & public'?'public life':x.toLowerCase()]))} told ${sel('er','at any time',Object.entries(ERA).map(([k,v])=>[k,v[0]]))}`;
const hit=s=>(!fl.ty||s.ty===fl.ty)&&(!fl.sec||s.sec===fl.sec)&&(!fl.er||ERA[fl.er][1](s.y))&&(!fl.q||(s.n+' '+s.t+' '+s.y).toLowerCase().includes(fl.q));
const count=()=>{const n=D.filter(hit).length;return n===1?'1 story':n+' stories'};
const pill=w=>`<div class="pill"><a href="#explore"${w?' aria-current="page"':''}>Wall</a><a href="#stories"${w?'':' aria-current="page"'}>List</a></div>`;

/* ---------- explore: a wall you drag, bent like the inside of a drum ---------- */
const wall=()=>{theme('#000000','#ffffff');fl.q='';const G2=GRID.map(k=>D[k]);
  main.innerHTML=`<h1 class="skip">Explore the stories</h1><div id="wall">${G2.map((s,i)=>`<a class="cell" href="#story-${s.id}" data-i="${i}" draggable="false"><span class="a"><b>${esc(s.n)}</b>${logo(s)}</span>${art(s,'span','','max(345px,22.2vw)').replace(/ src="([^"]*)" srcset="/,' data-src="$1" data-set="').replace('loading="lazy"','')}<span class="z"><span>${esc(s.sec)}</span><span>${s.y}</span></span></a>`).join('')}</div><div class="vig"></div><div class="dock">${pill(true)}<div class="sen">${sentence()}<output>${count()}</output></div></div>`;
  const W=$('#wall'),cs=[...W.children],COL=15,ROW=13;/* a browser draws a picture once and then stretches it, so a cell is laid out at the largest size it is ever shown and only ever pushed back from there */const M=1.155;let cw,ch,vw,vh,x=0,y=0,tx=0,ty=0,vx=0,vy=0,down=null,moved=0,idle=performance.now(),raf;
    const size=()=>{vw=innerWidth;vh=innerHeight;cw=Math.max(Math.min(300,vw*.62),vw/5.2,(vw*1.3)/(COL-1));ch=Math.max(cw+72,(vh*1.35)/(ROW-1));cs.forEach(c=>{c.style.width=cw*M+'px';c.style.height=ch*M+'px'})};
  const mod=(a,n)=>((a%n)+n)%n;
  const draw=now=>{raf=requestAnimationFrame(draw);
    if(!down){tx+=vx;ty+=vy;vx*=.94;vy*=.94;if(!still&&now-idle>2500&&!W.querySelector(':focus-visible')){tx-=.28;ty-=.1}}
    x+=(tx-x)*.12;y+=(ty-y)*.12;const TW=COL*cw,TH=ROW*ch;
    for(let i=0;i<cs.length;i++){const c=cs[i],r=Math.floor(i/COL);let px=mod((i%COL)*cw+x+(r%2?0:0)+cw,TW)-cw,py=mod(r*ch+y+ch,TH)-ch;
      if(px>vw/2+TW/2-cw)px-=TW;if(py>vh/2+TH/2-ch)py-=TH;
      const nx=(px+cw/2-vw/2)/(vw/2),ny=(py+ch/2-vh/2)/(vh/2);
      if(Math.abs(nx)>1.75||Math.abs(ny)>1.9){if(c.style.visibility!=='hidden')c.style.visibility='hidden';continue}
      if(c.style.visibility)c.style.visibility='';
      const g=c.im;if(g&&g.dataset.set&&(Math.abs(nx)<1.45&&Math.abs(ny)<1.5)){g.srcset=g.dataset.set;g.src=g.dataset.src;delete g.dataset.set}
      c.style.transform=`translate3d(${(vw/2+nx*vw/2*M-cw*M/2).toFixed(1)}px,${(vh/2+ny*vh/2*M-ch*M/2).toFixed(1)}px,${(nx*nx*125+ny*ny*45-170).toFixed(1)}px) rotateY(${(-nx*17).toFixed(2)}deg) rotateX(${(ny*7).toFixed(2)}deg)`}};
  cs.forEach(c=>c.im=c.querySelector('img'));size();tx=x=vw/2-cw*7.5;ty=y=vh/2-ch*6.5;listen(window,'resize',size);
  const wake=()=>idle=performance.now();
  listen(W,'pointerdown',e=>{if(e.button)return;down={x:e.clientX,y:e.clientY,tx,ty,lx:e.clientX,ly:e.clientY};moved=0;vx=vy=0;wake()});
  listen(window,'pointermove',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;moved=Math.max(moved,Math.hypot(dx,dy));if(moved>5)W.classList.add('drag');vx=e.clientX-down.lx;vy=e.clientY-down.ly;down.lx=e.clientX;down.ly=e.clientY;tx=down.tx+dx*1.25;ty=down.ty+dy*1.25;wake()});
  const up=()=>{down=null;W.classList.remove('drag');wake()};listen(window,'pointerup',up);listen(window,'pointercancel',up);
  listen(W,'click',e=>{const c=e.target.closest('.cell');if(moved>5||(c&&c.classList.contains('dim'))){e.preventDefault();return}if(c)c.querySelector('.art').style.viewTransitionName='art'});
  listen(W,'dragstart',e=>e.preventDefault());
  listen(W,'wheel',e=>{e.preventDefault();tx-=e.deltaX;ty-=e.deltaY;wake()},{passive:false});
  const go=i=>{tx=vw/2-cw/2-(i%COL)*cw;ty=vh/2-ch/2-Math.floor(i/COL)*ch;const TW=COL*cw,TH=ROW*ch;tx+=Math.round((x-tx)/TW)*TW;ty+=Math.round((y-ty)/TH)*TH;vx=vy=0;wake()};
  listen(W,'focusin',e=>{const c=e.target.closest('.cell');W.scrollTo(0,0);if(c&&c.matches(':focus-visible'))go(+c.dataset.i)});
  const apply=()=>{cs.forEach((c,i)=>{const ok=hit(G2[i]);c.classList.toggle('dim',!ok);c.tabIndex=ok?0:-1});$('.sen output').textContent=count();const f=G2.findIndex(hit);if((fl.ty||fl.sec||fl.er)&&f>=0)go(f)};
  listen($('.sen'),'change',e=>{fl[e.target.dataset.k]=e.target.value;apply()});if(fl.ty||fl.sec||fl.er)apply();
  raf=requestAnimationFrame(draw);later(()=>cancelAnimationFrame(raf))};

/* ---------- list ---------- */
const list=()=>{theme('#0b0b0a','#f4f1ea');
  main.innerHTML=`<section class="ls"><h1 class="fil">${sentence()}</h1><div class="n"><output></output><input class="find" type="search" placeholder="Find a brand or a word" aria-label="Find a brand or a word" autocomplete="off">${pill(false)}</div><div id="rows"></div></section>${foot}`;
  const d=()=>{$('.ls output').textContent=count();$('#rows').innerHTML=D.filter(hit).sort((a,b)=>b.y-a.y).map(s=>`<a class="rowl" style="${vars(s)}" href="#story-${s.id}">${art(s,'span','','90px')}<b>${esc(s.n)}</b><span class="q">${esc(s.t)}</span><span class="h">${esc(s.sec)}</span><span>${s.y}</span></a>`).join('')||'<p>No story matches that yet.</p>'};d();$('.find').value=fl.q;listen($('.find'),'input',e=>{fl.q=e.target.value.trim().toLowerCase();d()});
  listen($('.fil'),'change',e=>{fl[e.target.dataset.k]=e.target.value;d()})};

/* ---------- story ---------- */
const G={4:'On the public record',3:'Seen from outside',2:'The brand’s own numbers',1:'No measured result'};
const SITE='https://readthecollectors.com',SLOT='[your product: what it is, who it is for, what it replaces]';
const prompt=(s,b,p)=>`You are a brand strategist who studies stories that worked. Help me apply one proven story mechanism to my next launch.

THE STORY (from The Collectors: ${SITE}/#story-${s.id})
${s.n}, ${s.y}: ${s.t}
What happened: ${cut(b.story,650)}
The result: ${cut(String(b.ev).split('\n')[0],280)}
Why it worked: ${cut(b.why,450)}
The mechanism (${s.ty}): ${cut(b.steal.map(m=>m.join(': ')).join(' '),420)}

MY PRODUCT
${p||SLOT}

YOUR JOB
1. Name the mechanism in one sentence, stripped of ${s.n}'s details. I want the move, not the costume.
2. Map it onto my product: the belief people must buy first, the doubter or enemy, and the proof I can show.
3. Give me three launch concepts that use this exact mechanism. For each: a headline, the story in three sentences, and where it should run first.
4. Pick the strongest and write the launch post for X or LinkedIn, under 90 words, plain human voice.
5. Tell me the one way this could backfire for a product like mine.

Don't invent facts about my product. If you need a detail, ask me first.`;
const kept=()=>{try{const a=JSON.parse(mem('tc-saved')||'[]');return Array.isArray(a)?a:[]}catch(e){return []}};
const story=id=>{const s=BY[id];if(!s)return false;theme(s.bg,s.ink,s.ac);const i=D.indexOf(s),at=k=>D[(i+k+D.length)%D.length],n=at(1),hf=s.f==='a'?'s':s.f,nb=(o,c)=>`<a class="f-${o.f} ${c}" href="#story-${o.id}">${esc(o.n)}</a>`;
  main.innerHTML=`<article class="st"><div class="strip">${nb(at(-2),'')}${nb(at(-1),'')}<h1 class="f-${s.f}">${esc(s.n)}</h1>${nb(n,'nx')}${nb(at(2),'')}</div>
  ${art(s,'div',s.tall?'stage tall':'stage','100vw','76svh').replace('<img ','<img class="kb" ').replace('loading="lazy" ','')}
  <div class="cred"><span>${esc(s.cr||'Words from the campaign or the story')}</span><span>${logo(s)}</span></div>
  <section class="lead"><h2 class="f-${hf}">${esc(s.t)}</h2><div><dl><div><dt>Year</dt><dd>${s.y}</dd></div><div><dt>Field</dt><dd>${esc(s.sec)}</dd></div><div><dt>It’s about</dt><dd>${esc(ABOUT[s.ty]||s.ty)}</dd></div><div><dt>Proof</dt><dd><a href="#proof">${G[s.g]}</a></dd></div></dl><button class="box sv" type="button"></button></div></section>
  <div id="body" aria-busy="true"></div></article>
  <a class="nxt" href="#story-${n.id}" style="${vars(n)}"><span>Next story</span><h2 class="f-${n.f}">${esc(n.n)}</h2></a>`;
  const sv=$('.sv'),ds=()=>{const on=kept().includes(id);sv.textContent=on?'Saved':'Save this story';sv.setAttribute('aria-pressed',on)};ds();sv.onclick=()=>{const a=kept(),on=a.includes(id);mem('tc-saved',JSON.stringify(on?a.filter(x=>x!==id):[id,...a]));ds();toast(on?'Taken off your saved stories.':'Saved in this browser. Find it in the footer, under Saved stories.')};
  const box=$('#body');get(`s/${id}.json`).then(b=>{if(!box.isConnected)return;box.removeAttribute('aria-busy');box.innerHTML=`
  <section class="flip"><div><small>What people believed before</small><p class="f-${hf}">${esc(b.fr)}</p></div><div><small>What the story made them believe</small><p class="f-${hf}">${esc(b.to)}</p></div></section>
  ${b.beats.length?`<section class="beats">${['The problem','The move','The result'].map((h,i)=>`<div><h2>${h}</h2><p>${esc(b.beats[i])}</p></div>`).join('')}</section>`:''}
  ${show(b.x[0],hf)}
  <section class="sec"><h2>Who they are</h2><div class="pr">${pr(b.brand)}</div></section><section class="sec"><h2>Before</h2><div class="pr">${pr(b.ctx)}</div></section><section class="sec"><h2>The story</h2><div class="pr">${pr(b.story)}</div></section>${results(b.ev)}${show(b.x[1],hf)}<section class="sec"><h2>Why it worked</h2><div class="pr">${pr(b.why)}</div></section>
  <section class="sec"><h2>What to steal</h2><ul class="mv">${b.steal.map(m=>`<li><h3 class="f-${hf}">${esc(m[0])}</h3>${m[1]?`<p>${esc(m[1])}</p>`:''}</li>`).join('')}</ul></section>${b.ai?`
  <section class="sec cai"><h2>How a crypto or AI project could steal this</h2><p class="f-${hf}">${esc(caps(b.ai))}</p></section>`:''}
  <section class="use"><h2 class="f-${hf}">Now do it for your product.</h2><form><label for="up">What are you building?</label><input id="up" type="text" autocomplete="off" placeholder="An AI note-taker for doctors" value="${esc(mem('tc-product'))}"><div><button class="box" type="submit">Copy as a prompt</button><a class="box" id="uc" target="_blank" rel="noopener">Open in Claude</a></div></form></section>
  <section class="sec"><h2>Sources</h2><div class="srcs">${b.src.map(x=>`<a href="${url(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a>`).join('')}</div></section>`;
    const up=$('#up'),lk=()=>$('#uc').href=claude(prompt(s,b,up.value.trim()));lk();up.oninput=()=>{mem('tc-product',up.value.trim());lk()};up.form.onsubmit=e=>{e.preventDefault();copy(prompt(s,b,up.value.trim()),'Copied. Paste it into Claude or ChatGPT.')}
  }).catch(()=>{if(box.isConnected)box.innerHTML='<section class="sec"><h2>This story didn’t load.</h2><div class="pr"><p>Check your connection and refresh the page.</p></div></section>'});
  const mid=()=>{const b=$('.strip'),h=b.querySelector('h1');b.scrollLeft=innerWidth>820?h.offsetLeft+h.offsetWidth/2-b.clientWidth/2:0};mid();document.fonts.ready.then(()=>$('.strip')&&mid());listen(window,'resize',mid);return true};

/* ---------- visual summaries: every figure comes from visuals.json, checked against the story's own text ---------- */
const by=e=>e.by?`<small>${esc(e.by)}</small>`:'';
const size=t=>{const n=String(t).length;return n>12?' xs':n>7?' sm':''};
const DRAW={
  bars:(e,f)=>{const mx=Math.max(...e.d.map(x=>x[1]));return `<figcaption>${esc(e.t)}</figcaption><div class="bars" style="--ch:${Math.max(...e.d.map(x=>String(x[2]).length))}">${e.d.map(x=>`<div style="--p:${Math.max(.004,x[1]/mx).toFixed(3)}"><span>${esc(x[0])}</span><i></i><b class="f-${f}">${esc(x[2])}</b></div>`).join('')}</div>${by(e)}`},
  up:(e,f)=>{const a=100,z=100+e.v,mx=Math.max(a,z);return `<div class="upx"><div><b class="hugen f-${f}">${e.v>0?'+':'−'}${Math.abs(e.v)}%</b><figcaption>${esc(e.t)}</figcaption>${by(e)}</div><div class="cols" aria-hidden="true"><div><i style="--h:${(a/mx*100).toFixed(1)}%"></i><span>Before</span></div><div><i style="--h:${(z/mx*100).toFixed(1)}%"></i><span>After</span></div></div></div>`},
  share:(e,f)=>`<b class="hugen f-${f}">${e.v}%</b><div class="shr" aria-hidden="true"><i style="--w:${e.v}%"></i></div><figcaption>${esc(e.t)}</figcaption>${by(e)}`,
  time:(e,f)=>`<ol class="tim" style="--n:${e.d.length}">${e.d.map(x=>`<li><b class="f-${f}">${esc(x[0])}</b><span>${esc(x[1])}</span></li>`).join('')}</ol>${by(e)}`,
  nums:(e,f)=>`<div class="nums" style="--n:${e.d.length}">${e.d.map(x=>`<div><b class="hugen f-${f}${size(x[0])}">${esc(x[0])}</b><span>${esc(x[1])}</span></div>`).join('')}</div>${by(e)}`,
  quote:(e,f)=>`<blockquote class="f-${f}">“${esc(e.q)}”</blockquote>${by(e)}`};
const show=(e,f)=>e&&DRAW[e.k]?`<figure class="viz v-${e.k}">${DRAW[e.k](e,f)}</figure>`:'';

/* ---------- cards ---------- */
let ci=0,ct='';
const cards=()=>{theme('#0b0b0a','#f4f1ea');
  main.innerHTML=`<section class="dk"><h1 class="dq">Show me ideas to steal about <select aria-label="What the idea is about"><option value="">anything</option>${[...new Set(D.map(s=>s.ty))].map(t=>`<option value="${esc(t)}"${ct===t?' selected':''}>${esc(ABOUT[t]||t)}</option>`).join('')}</select></h1><div class="pile" id="pile" tabindex="0" aria-label="Cards. Use the left and right arrow keys."></div><div class="ctl"><button class="rb" id="cp" type="button" aria-label="Previous card">${ic.prev}</button><output id="cn" aria-live="polite"></output><button class="rb" id="cx" type="button" aria-label="Next card">${ic.next}</button></div></section>`;
  const pile=$('#pile');get('moves.json').then(a=>{if(pile.isConnected)deal(a)}).catch(()=>{if(pile.isConnected)pile.innerHTML='<p>The cards didn’t load. Check your connection and refresh the page.</p>'})};
const deal=ALL=>{let M=[];const pick=()=>M=ALL.map(m=>({s:BY[m[0]],h:m[1],p:m[2]})).filter(m=>!ct||m.s.ty===ct);pick();
  const P=$('#pile'),at=k=>M[(k%M.length+M.length)%M.length];
  const mk=k=>{const m=at(k),s=m.s,e=document.createElement('div');e.className='card'+(s.img?'':' flat');e.style.cssText=vars(s);e.innerHTML=`${art(s,'span','',innerWidth>820?'40vw':'94vw',innerWidth>820?'540px':'40vw')}<div class="bd"><div><h2 class="f-${s.f==='a'?'s':s.f}">${esc(m.h)}</h2><p>${esc(m.p)}</p></div><div class="ft"><a href="#story-${s.id}">${esc(s.n)}<br>${s.y}</a><button class="box" type="button">Copy as a prompt</button></div></div>`;e.querySelector('button').onclick=()=>{const t=`Use this idea from The Collectors on my product.\n\nThe idea: ${m.h}. ${m.p}\nWhere it comes from: ${s.n}, ${s.y}. ${s.t}\n\nMy product: [what you sell, and to whom]\n\nGive me three ideas built only on this idea.`;navigator.clipboard.writeText(t).then(()=>toast('Copied. Paste it into Claude or ChatGPT.'),()=>toast('Your browser blocked copying.'))};return e};
  let q=[];const place=()=>{q.forEach((e,p)=>{e.dataset.p=p;e.inert=p>0;e.style.transform=''});$('#cn').textContent=`${(ci%M.length+M.length)%M.length+1} of ${M.length} ideas`};
  const fill=()=>{P.innerHTML='';q=[];for(let k=0;k<5;k++){const e=mk(ci+k);q.push(e);P.append(e)}place()};fill();$('.dq select').onchange=e=>{ct=e.target.value;ci=0;pick();fill()};
  const step=d=>{if(d>0){const o=q.shift();o.style.transform='';o.classList.add('out');o.inert=true;setTimeout(()=>o.remove(),650);ci++;const e=mk(ci+4);e.dataset.p=4;P.append(e);q.push(e)}else{ci--;const e=mk(ci);e.classList.add('outr');P.append(e);e.getBoundingClientRect();q.unshift(e);q.pop().remove();requestAnimationFrame(()=>e.classList.remove('outr'))}place()};
  $('#cx').onclick=()=>step(1);$('#cp').onclick=()=>step(-1);
  listen(window,'keydown',e=>{if(e.target.closest('select,input,.dd,.ddl'))return;if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)});
  let s0=null;P.style.touchAction='pan-y';listen(P,'pointerdown',e=>{if(!e.target.closest('button,a'))s0=e.clientX});listen(window,'pointermove',e=>{if(s0===null)return;const d=e.clientX-s0;q[0].style.transition='none';q[0].style.transform=`translateX(${d}px) rotate(${d*.012}deg)`});
  const end=e=>{if(s0===null)return;const d=e.clientX-s0;s0=null;q[0].style.transition='';if(Math.abs(d)>90)step(d<0?1:-1);else q[0].style.transform=''};listen(window,'pointerup',end);listen(window,'pointercancel',end)};

/* ---------- research ---------- */
const RK={'who-says-it-worked':'btw','five-rules-checked':'elizabeth','ai-and-crypto':''};
let PG={};
const cover=k=>`<div class="cv">${RK[k]?`<img src="img/l/${RK[k]}.webp" alt="" style="object-position:50% 15%">`:`<span class="co">12</span>`}</div>`;
const paper=()=>theme('#ffffff','#0b0b0a','#c0261c');
const research=()=>{paper();const c=(k,l)=>`<a class="${l?'ld':''}" href="#research-${k}">${cover(k)}<h2>${esc(R[k].h)}</h2><p>${esc(R[k].d)}</p></a>`;
  main.innerHTML=`<section class="rs"><h1 class="mast">Research</h1><div class="sub"><span>Three reports</span><span>Counted from 195 stories</span><a href="#proof">How we grade proof</a></div><div class="mag">${c('five-rules-checked')}${c('who-says-it-worked',1)}${c('ai-and-crypto')}</div></section>${foot}`};
const report=k=>{if(!R[k])return false;paper();main.innerHTML=`<article class="rep"><header><h1>${esc(R[k].h)}</h1><p>${esc(R[k].d)}</p></header>${RK[k]?`<figure><img src="img/${RK[k]}.webp" alt=""></figure>`:''}<div class="art-b">${R[k].a}</div></article>${foot}`;return true};

/* ---------- our own dropdown ----------
   every <select> stays in the page as the source of truth; this draws the button and the list in the site's type */
let ddOpen=null;
const dress=s=>{s.dataset.dd=1;s.tabIndex=-1;s.setAttribute('aria-hidden','true');const b=document.createElement('button');b.type='button';b.className='dd';b.setAttribute('role','combobox');b.setAttribute('aria-haspopup','listbox');b.setAttribute('aria-expanded','false');
  const name=s.getAttribute('aria-label')||'Choose';s.removeAttribute('aria-label');
  const sync=()=>{b.innerHTML=`<span>${esc(s.options[s.selectedIndex].text)}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>`;b.setAttribute('aria-label',`${name}: ${s.options[s.selectedIndex].text}`)};sync();s.addEventListener('change',sync);s.after(b);
  let L,back,at,typed='',tt;
  const close=f=>{if(!L)return;L.remove();back.remove();L=back=null;ddOpen=null;b.setAttribute('aria-expanded','false');b.removeAttribute('aria-controls');b.removeAttribute('aria-activedescendant');removeEventListener('resize',shut);removeEventListener('scroll',shut);if(f)b.focus({preventScroll:true})};
  const shut=()=>close();
  const mark=(k,scroll)=>{at=(k+s.options.length)%s.options.length;[...L.children].forEach((o,j)=>o.classList.toggle('at',j===at));b.setAttribute('aria-activedescendant',L.children[at].id);if(scroll)L.children[at].scrollIntoView({block:'nearest'})};
  const choose=k=>{const ch=s.selectedIndex!==k;s.selectedIndex=k;close(true);if(ch)s.dispatchEvent(new Event('change',{bubbles:true}))};
  const open=()=>{if(ddOpen)ddOpen();back=document.createElement('div');back.className='ddb';back.onclick=()=>close(true);L=document.createElement('div');L.className='ddl';L.id='ddl';L.setAttribute('role','listbox');L.setAttribute('aria-label',name);
    L.innerHTML=[...s.options].map((o,k)=>`<div role="option" id="ddo${k}" aria-selected="${k===s.selectedIndex}"><span>${esc(o.text)}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12.5l5.5 5.5L20 6.5"/></svg></div>`).join('');
    L.onpointerdown=e=>e.preventDefault();L.onpointermove=e=>{const o=e.target.closest('[role=option]');if(o&&e.pointerType==='mouse')mark([...L.children].indexOf(o))};L.onclick=e=>{const o=e.target.closest('[role=option]');if(o)choose([...L.children].indexOf(o))};
    document.body.append(back,L);b.setAttribute('aria-expanded','true');b.setAttribute('aria-controls','ddl');ddOpen=close;
    if(innerWidth>820){const r=b.getBoundingClientRect(),h=L.offsetHeight,below=innerHeight-r.bottom-24,above=r.top-24,up=below<Math.min(h,380)&&above>below;L.style.maxHeight=(up?above:below)+'px';L.style.left=Math.max(16,Math.min(r.left,innerWidth-L.offsetWidth-16))+'px';if(up)L.style.bottom=innerHeight-r.top+8+'px';else L.style.top=r.bottom+8+'px'}
    mark(s.selectedIndex,true);addEventListener('resize',shut);addEventListener('scroll',shut,{passive:true})};
  b.onclick=()=>L?close(true):open();b.onblur=()=>setTimeout(()=>{if(L&&document.activeElement!==b)close()},120);
  b.onkeydown=e=>{const k=e.key;if(!L){if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();open()}return}
    if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();mark(at+(k==='ArrowDown'?1:-1),true)}else if(k==='Home'||k==='End'){e.preventDefault();mark(k==='Home'?0:s.options.length-1,true)}else if(k==='Enter'||k===' '){e.preventDefault();choose(at)}else if(k==='Escape'){e.preventDefault();close(true)}else if(k==='Tab')close();
    else if(k.length===1){typed+=k.toLowerCase();clearTimeout(tt);tt=setTimeout(()=>typed='',600);const j=[...s.options].findIndex(o=>o.text.toLowerCase().startsWith(typed));if(j>=0)mark(j,true)}}};
const dressAll=()=>main.querySelectorAll('select:not([data-dd])').forEach(dress);
new MutationObserver(dressAll).observe(main,{childList:true,subtree:true});

/* ---------- routes ---------- */
/* links from the previous site, and the one-idea links the MCP server hands out, still land somewhere sensible */
const OLD=h=>{if(/^(browse|sectors|eras)$|^(sector|era|type)-/.test(h))return 'stories';if(h==='steal')return 'templates';if(h==='join'||h==='pass'&&!PASS)return 'home';const m=h.match(/^move-(.+)-\d+$/);return m?'story-'+m[1]:h};
const route=()=>{let h=decodeURIComponent(location.hash.slice(1))||'home';const to=OLD(h);if(to!==h){history.replaceState(null,'','#'+to);h=to}stop.forEach(f=>f());stop=[];if(ddOpen)ddOpen();
  document.body.className='';let ok=true;const v=h.split('-')[0];
  if(h==='explore')wall();else if(h==='stories')list();else if(h==='cards')cards();else if(h==='research')research();
  else if(h!=='ask'&&Object.hasOwn(PG,h))PG[h]();
  else if(v==='research')ok=report(h.slice(9));else if(v==='story')ok=story(h.slice(6));else if(h==='home')home();else ok=false;
  if(!ok){location.replace('#home');return}
  if(v!=='home'&&v!=='explore')document.body.classList.add('solid');
  document.querySelectorAll('#nav nav a').forEach(a=>a.getAttribute('href')==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  document.title=(BY[h.slice(6)]?BY[h.slice(6)].n+', ':'')+'The Collectors';scrollTo(0,0);menu(false);nav.classList.remove('up')};
const nav=$('#nav'),menu=o=>{$('#menu').hidden=!o;$('#menuB').textContent=o?'Close':'Menu';$('#menuB').setAttribute('aria-expanded',o)};
$('#menuB').onclick=()=>menu($('#menu').hidden);
document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const h=a.getAttribute('href')||'';
  if(h.startsWith('#story-')&&!BY[h.slice(7)]){e.preventDefault();toast('That story isn’t in the library.')}else if(h===location.hash){menu(false);scrollTo({top:0,behavior:'smooth'})}});
for(const v of ['pointerenter','focusin'])$('.sgw').addEventListener(v,()=>PG.warm(),{once:true});
$('.sgx').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;b.blur();PG.ask(b.dataset.ask)});
let ly=0;addEventListener('scroll',()=>{const y=scrollY;if(Math.abs(y-ly)>6){nav.classList.toggle('up',y>ly&&y>140);ly=y}},{passive:true});
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
addEventListener('hashchange',()=>{if(document.startViewTransition&&!still)document.startViewTransition(route);else route()});
PG=window.PAGES({$,D,BY,G,main,theme,foot,art,vars,esc,url,cut,copy,claude,mem,kept,get,listen,toast,SITE,prompt,hf:s=>s.f==='a'?'s':s.f,route:()=>route()});
history.scrollRestoration='manual';route();
}
