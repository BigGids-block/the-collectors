/* The Strategist and the quieter pages: templates, sources, proof, connect, pass, saved, submit, about. */
window.PAGES=X=>{
const {$,D,BY,G,main,theme,foot,art,vars,esc,url,cut,copy,claude,mem,kept,get,listen,toast,SITE,prompt,hf,route}=X;
const dark=()=>theme('#0b0b0a','#f4f1ea');
const page=(h,lead,body,cls='')=>{main.innerHTML=`<section class="pg ${cls}"><header><h1>${h}</h1>${lead?`<p>${lead}</p>`:''}</header>${body}</section>${foot}`};
const oops=el=>()=>{if(el.isConnected)el.innerHTML='<p>This didn’t load. Check your connection and refresh the page.</p>'};

/* ---------- strategist ---------- */
const MOVE={'Identity':'Sell who they become','Rebellion/enemy':'Pick a common enemy','Belonging/tribe':'Give them a tribe to join','Community lore':'Build lore your users retell','Underdog':'Be the underdog, out loud','Demystify the complex':'Make the complex obvious','Before and after':'Show the before and after','Curiosity gap':'Open a curiosity gap','Hope/optimism':'Sell the hopeful future','Fear/protection':'Protect them from a real fear','Vision/mission':'Recruit them into a mission'};
const SELLS={business:'selling to businesses and professionals',consumer:'selling to consumers',developer:'selling to developers',creator:'selling to creators',public:'asking the public for support'};
let pend='',matcher;
const loadMatch=()=>matcher||(matcher=new Promise((ok,no)=>{const s=document.createElement('script');s.src='match.js';s.onload=()=>ok(window.TCMatch);s.onerror=e=>{matcher=null;no(e)};document.body.append(s)}));
const sents=t=>(t.trim()+'.').replace(/\.{2,}/g,'.').replace(/([?!])\./g,'$1').replace(/([.?!] )([a-z])/g,(m,a,b)=>a+b.toUpperCase());
const note=r=>{const Q=r.query,who=Q.customer?SELLS[Q.customer]:'';
  if(r.fit==='unknown')return ['I couldn’t tell what kind of business this is, so these are broad picks.','Say what it is and who pays for it, for example “a bookkeeping service for restaurants”, and you’ll get a closer match.'];
  const as=`I read this as ${/^[aeiou]/i.test(Q.label)?'an':'a'} ${Q.label}${who?', '+who:''}.${Q.problemLabel?` Your hardest job is ${Q.problemLabel}.`:''}`;
  return [as,r.fit==='close'?'These stories come from businesses like yours.':'The library has no story from a business quite like yours yet. These come from other fields, because the idea still works. Steal the idea, not the details.']};
const line=s=>`[${s.id}] ${s.brand.replace(/\s*\(.*\)/,'')} (${s.year}), ${s.type}: ${cut(s.title,150)}\n  Why it worked: ${cut(s.why,230)}\n  The move: ${cut(s.steal,200)}`;
const full=(p,a,L)=>`You are The Collectors AI Strategist. The Collectors (${SITE}) is a library of real, sourced brand stories that made people buy. Its view: great products don't sell themselves, stories do.

I'm building: ${p}${a?`\nIt's for: ${a}`:''}

First, in one or two lines, say what kind of business this is, who pays for it, and the hardest thing it has to make people believe. Then, from the stories below, pick the three whose mechanism answers that problem best (three different mechanisms). Judge fit on business model, customer and problem, not on shared words or on how famous the brand is, and prefer recent stories when two fit equally. If none of these stories comes from a business like mine, say so plainly and explain why each mechanism still transfers. For each angle give me:
- the mechanism, in one line
- the story it comes from, and why it fits my product
- the move, specific to my product
- a launch headline (under 14 words)
- a first post for X or LinkedIn, 50 to 90 words, plain human voice, no hashtags

Use only these stories. Separate the mechanism from the brand's details. Don't invent facts about my product: leave [blanks] where you need them. End by telling me which angle to launch with first, and why.

THE STORIES
${L.map(line).join('\n\n')}`;
const run=async(p,a)=>{const out=$('#sgo'),b=$('#sgf button[type=submit]');mem('tc-product',p);b.disabled=true;b.textContent='Reading the library';
  try{const [M,S]=await Promise.all([loadMatch(),get('lib.json')]),r=M.match(S,p,a),bodies=await Promise.all(r.pick.map(x=>get(`s/${x.story.id}.json`)));if(!out.isConnected)return;
    const n=note(r),fp=full(p,a,r.pick.map(x=>x.story).concat(r.pool)),tech=r.query.kinds.some(k=>['software','ai','crypto'].includes(k));
    out.innerHTML=`<div class="rd"><p class="big2">${esc(n[0])}</p><p>${esc(n[1])}</p></div>${r.pick.map((x,i)=>{const s=BY[x.story.id],m=bodies[i].steal[0],ai=tech&&x.story.cryptoAi?x.story.cryptoAi:'';return `<article class="ang" style="${vars(s)}"><a class="pc" href="#story-${s.id}" aria-label="${esc(s.n)}, ${s.y}. Read the story">${art(s,'span','',innerWidth>820?'50vw':'100vw',innerWidth>820?'88svh':'80vw')}</a><div><h2 class="f-${hf(s)}">${esc(MOVE[s.ty]||s.ty)}</h2><p class="fr2">${esc(s.n)} did it in ${s.y}.</p><h3>The idea to steal</h3><p>${esc(sents(m.filter(Boolean).join('. ')+(ai?'. '+ai:'')))}</p><h3>Why it could work for you</h3><p>${esc(x.transfer)}</p><div class="bt"><a class="box" href="#story-${s.id}">Read the story</a><a class="box" target="_blank" rel="noopener" href="${esc(claude(prompt(s,bodies[i],p)))}">Write it with Claude</a></div></div></article>`}).join('')}
    <div class="rd end"><p class="big2">Want headlines and first posts, written for your product?</p><p>This page matches you to stories. Claude does the writing: the button opens a chat with your product and ten matching stories already filled in.</p><div class="bt"><a class="box" target="_blank" rel="noopener" href="${esc(claude(fp))}">Open it all in Claude</a><button class="box" type="button" id="fpc">Copy the prompt</button></div></div>`;
    $('#fpc').onclick=()=>copy(fp,'Copied. Paste it into Claude or ChatGPT.');out.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})
  }catch(e){oops(out)()}b.disabled=false;b.textContent='Find my three stories'};
const warm=()=>{loadMatch().catch(()=>{});get('lib.json').catch(()=>{})};
const strategist=()=>{dark();warm();
  main.innerHTML=`<section class="sg"><form id="sgf"><h1><label for="sgq">I’m building</label></h1><textarea id="sgq" rows="1" maxlength="300" placeholder="an AI agent that books meetings"></textarea><div class="for"><label for="sga">for</label><input id="sga" type="text" maxlength="120" autocomplete="off" placeholder="sales teams"></div><div class="fo"><p>Tell the AI Strategist what you’re making. It goes through all ${D.length} stories and hands you three that worked for a business like yours, with the idea to steal from each.</p><button class="box" type="submit">Find my three stories</button></div></form><div id="sgo" aria-live="polite"></div></section>${foot}`;
  const q=$('#sgq'),grow=()=>{q.style.height='auto';q.style.height=q.scrollHeight+'px'};q.oninput=grow;listen(window,'resize',grow);document.fonts.ready.then(()=>q.isConnected&&grow());
  q.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#sgf').requestSubmit()}};
  $('#sgf').onsubmit=e=>{e.preventDefault();const p=q.value.trim();if(p.length<8){toast('Say a little more about what you’re building.');q.focus();return}run(p,$('#sga').value.trim())};
  if(pend){q.value=pend;grow();const p=pend;pend='';run(p,'')}else{q.value=mem('tc-product');grow();if(innerWidth>820)q.focus({preventScroll:true})}};
const ask=p=>{pend=p;if(location.hash==='#strategist')route();else location.hash='strategist'};

/* ---------- templates ---------- */
const templates=()=>{dark();page('Fill in the blanks.','Thirty story shapes. Swap the bracketed parts for your own words.','<div id="tl" class="tl"></div>');
  const el=$('#tl');get('templates.json').then(T=>{if(!el.isConnected)return;el.innerHTML=T.map((t,i)=>`<article><h2>${esc(t[0])}</h2><div><p class="tp">${esc(t[2]).replace(/\[([^\]]+)\]/g,'<mark>$1</mark>')}</p><p>${esc(t[1])}</p></div><button class="box" type="button" data-i="${i}">Copy</button></article>`).join('');el.onclick=e=>{const b=e.target.closest('button');if(b)copy(T[+b.dataset.i][2],'Copied. Fill in the brackets.')}}).catch(oops(el))};

/* ---------- sources ---------- */
const KIND={press:'Press and trade press',record:'Public records and research',brand:'The brand or its agency',award:'Award entries',ref:'Reference and personal sites'};
const sources=()=>{theme('#ffffff','#0b0b0a','#c0261c');page('Sources','Every story links to where it came from. This is the whole list.','<div class="srb"><label>Show me <select aria-label="Kind of source"><option value="">every source</option>'+Object.entries(KIND).map(([k,l])=>`<option value="${k}">${l.toLowerCase()}</option>`).join('')+'</select></label><input class="find" type="search" placeholder="Find a paper, an archive or a brand" aria-label="Find a source" autocomplete="off"><output></output></div><div id="srl"></div><button class="box" id="srm" type="button">Show more</button>','paper');
  const el=$('#srl'),mo=$('#srm');let k='',q='',n=40,A=[];
  const d=()=>{const L=A.filter(x=>(!k||x[1]===k)&&(!q||x[0].includes(q)||x[2].some(c=>((BY[c[0]]||{}).n+' '+c[1]).toLowerCase().includes(q))));$('.srb output').textContent=`${L.length} ${L.length===1?'publication':'publications'}`;mo.hidden=L.length<=n;
    el.innerHTML=L.slice(0,n).map(x=>`<details><summary><b>${esc(x[0])}</b><span>${KIND[x[1]]}</span><span>${x[2].length} ${x[2].length===1?'link':'links'}</span></summary><ul>${x[2].map(c=>`<li><a href="${url(c[2])}" target="_blank" rel="noopener">${esc(c[1])}</a><a href="#story-${c[0]}">${esc(BY[c[0]].n)}</a></li>`).join('')}</ul></details>`).join('')||'<p>No publication matches that. Try a brand name or a shorter word.</p>'};
  get('sources.json').then(a=>{if(!el.isConnected)return;A=a;d();$('.srb select').onchange=e=>{k=e.target.value;n=40;d()};$('.srb input').oninput=e=>{q=e.target.value.trim().toLowerCase();n=40;d()};mo.onclick=()=>{n+=80;d()}}).catch(oops(el))};

/* ---------- proof ---------- */
const proof=()=>{theme('#ffffff','#0b0b0a','#c0261c');const c=n=>D.filter(s=>s.g===n).length;
  const T={4:['Anyone can check it without asking the brand: an election, a law, a court, a stock market, an archive, or a study by people with nothing to sell.','deepseek-r1-2025'],3:['Someone outside the brand saw it happen: reporters, researchers, app trackers or historians. They may be repeating some figures they were given.','claude-super-bowl-2026'],2:['The brand, its agency or an award entry gives the figure, and nobody outside has checked it. It may well be true. Say whose number it is.','pudgy-penguins-2023'],1:['The story is real and sourced, but nobody published what it changed. Steal the craft. Don’t promise anyone a result.','street-bar-kilteely-2026']};
  page('How we grade proof','A source shows the story was told. It doesn’t show that it worked. So every story also gets a grade for one question: who, apart from the brand, saw it work?',`<div class="gr">${[4,3,2,1].map(n=>{const s=BY[T[n][1]].g===n?BY[T[n][1]]:D.find(x=>x.g===n);return `<article><b class="ct">${c(n)}</b><div><h2>${G[n]}</h2><p>${T[n][0]}</p><p>For example, <a href="#story-${s.id}">${esc(s.n)}, ${s.y}</a>.</p></div></article>`}).join('')}</div><div class="two"><h2>What the grade doesn’t say</h2><div><p>It isn’t a score for the idea. Some of the best stories in the library have the lowest grade, because nobody measured them. It only tells you how careful to be when you repeat the result.</p><p>Claude, the AI that helps run this library, read each story and graded it by these rules. Nobody outside has checked the grades yet, so expect a few to move. If one looks wrong, <a href="https://x.com/_biggids" target="_blank" rel="noopener">send the evidence</a> and it will be fixed.</p></div></div>`,'paper')};

/* ---------- connect ---------- */
const connect=()=>{dark();const U=SITE+'/mcp';page('Put the library inside your own AI.','Connect it once. Then ask in plain words, and Claude or ChatGPT searches the stories, opens the sources and tells you what is safe to claim.',`<div class="lnk"><code>${U}</code><button class="box" type="button" id="cl">Copy the link</button></div><p class="sm">Free, with no sign-in. It only reads the stories.</p>
  <div class="two"><h2>In Claude</h2><ol><li>Open <a href="https://claude.ai/customize/connectors" target="_blank" rel="noopener">claude.ai/customize/connectors</a>.</li><li>Click <b>+ Add</b>, then <b>Add custom connector</b>.</li><li>Paste the link and click <b>Continue</b>.</li><li>For sign-in, choose <b>No sign-in</b>, then click <b>Add</b>.</li></ol></div>
  <div class="two"><h2>In ChatGPT</h2><ol><li>Open <a href="https://chatgpt.com/plugins" target="_blank" rel="noopener">chatgpt.com/plugins</a> on the web.</li><li>Click <b>+</b>, then <b>Add custom MCP server</b>.</li><li>Name it <b>The Collectors</b> and paste the link as the <b>Server URL</b>.</li><li>Choose <b>No authentication</b>, accept the warning, and click <b>Create as a plugin</b>.</li></ol></div>
  <div class="two"><h2>Good first questions</h2><div class="asks">${['Use The Collectors. I sell [what you sell] to [who]. Which three stories should I steal from, and why?','Use The Collectors to find brands that admitted a weakness and won. What could I admit?','Check this case study claim against The Collectors: what is safe to say, and what should I not claim? [paste it]'].map(t=>`<button type="button">${esc(t)}</button>`).join('')}<p class="sm">Click a question to copy it.</p></div></div>`);
  $('#cl').onclick=()=>copy(U,'Link copied.');$('.asks').onclick=e=>{const b=e.target.closest('button');if(b)copy(b.textContent,'Question copied.')}};

/* ---------- saved ---------- */
const saved=()=>{dark();const L=kept().map(i=>BY[i]).filter(Boolean);page('Your saved stories',L.length?'Kept in this browser.':'',L.length?`<div>${L.map(s=>`<a class="rowl" style="${vars(s)}" href="#story-${s.id}">${art(s,'span','','90px')}<b>${esc(s.n)}</b><span class="q">${esc(s.t)}</span><span class="h">${esc(s.sec)}</span><span>${s.y}</span></a>`).join('')}</div>`:'<div class="two"><h2>Nothing here yet.</h2><div><p>Open a story and choose Save this story. It will wait for you here.</p><a class="box" href="#explore">Explore the stories</a></div></div>')};

/* ---------- submit ---------- */
const submit=()=>{dark();page('Know a story that worked?','Send the campaign, the year and the proof that people bought in. We check every source before a story joins the library.',`<form id="sf" class="sf" novalidate>
  <div><label for="s1">Brand or movement</label><input id="s1" required autocomplete="off" placeholder="Pedigree Brazil"></div><div><label for="s2">Year it was told</label><input id="s2" required inputmode="numeric" autocomplete="off" placeholder="2025"></div>
  <div class="w2"><label for="s3">Where it was told</label><input id="s3" required autocomplete="off" placeholder="The ad, speech or text, and who made it"></div>
  <div class="w2"><label for="s4">What happened next</label><textarea id="s4" required rows="3" placeholder="Sales, sign-ups, donations or coverage. Add the figure if there is one."></textarea></div>
  <div class="w2"><label for="s5">Links to sources</label><textarea id="s5" required rows="2" placeholder="One per line"></textarea></div>
  <div class="w2"><label for="s6">Your name or X handle (optional)</label><input id="s6" autocomplete="off"></div>
  <div class="w2 fo"><p id="sn" role="status">This copies your story and opens X, so you can paste it into a message to @_biggids.</p><button class="box" type="submit">Copy and open X</button></div></form>`);
  $('#sf').onsubmit=e=>{e.preventDefault();const miss=[...e.target.querySelectorAll('[required]')].filter(x=>!x.value.trim());e.target.querySelectorAll('[required]').forEach(x=>x.toggleAttribute('data-miss',miss.includes(x)));if(miss.length){$('#sn').textContent=`Please fill in ${miss.length} more ${miss.length===1?'box':'boxes'}.`;miss[0].focus();return}
    const v=i=>$('#s'+i).value.trim();navigator.clipboard.writeText(`Story for The Collectors\nBrand: ${v(1)} (${v(2)})\nWhere: ${v(3)}\nWhat happened next: ${v(4)}\nSources:\n${v(5)}\nFrom: ${v(6)||'-'}`).then(()=>{$('#sn').textContent='Copied. Paste it into a message to @_biggids on X.';window.open('https://x.com/_biggids','_blank','noopener')},()=>{$('#sn').textContent='Your browser blocked copying. Select your text and send it to @_biggids on X.'})}};

/* ---------- about ---------- */
const about=()=>{dark();page('Great products don’t sell themselves. Stories do.','I collect the stories that worked, from Nike to the Bitcoin whitepaper, so we can tell better ones.',`<div class="two"><h2>What’s in here</h2><div><p>${D.length} real campaigns, speeches, founding tales and launches, from ${Math.min(...D.map(s=>s.y))} to this year. Each one is in plain words, points back to its sources, and ends with the idea you can steal.</p><p>If a claim has no source, it stays out.</p></div></div><div class="two"><h2>Made by Big Gids</h2><div><p>I tell a story every day on X: one that worked, and how today’s companies could use it. If your product is ahead of its story, that’s the work I do.</p><div class="bt"><a class="box" href="https://x.com/_biggids" target="_blank" rel="noopener">Message me on X</a><a class="box" href="#submit">Submit a story</a></div></div></div>`)};

/* ---------- founding pass ---------- */
/* The public Gumroad link for the pass, like 'https://name.gumroad.com/l/pass'. Gumroad takes the card, handles sales tax and VAT,
   and gives the buyer the files (made by scripts/pass/build.py). Empty = nothing can be bought. No secret belongs here. */
const BUY='';
const pass=()=>{dark();const ok=/^https:\/\/[\w-]+\.gumroad\.com\/l\/[\w-]+$/.test(BUY);page('The library is free. The pass keeps it growing.','You’ll never pay to read a story or check a source. The pass is the working copy, for people who use this at work.',`<div class="ps"><article><h2>The library</h2><b>$0</b><ul><li>All ${D.length} stories, with their sources</li><li>Every card, template and report</li><li>The AI Strategist</li><li>The Claude and ChatGPT connection</li></ul><a class="box" href="#explore">Start exploring</a></article><article class="fp"><h2>Founding pass</h2><b>$29</b><ul><li>All 782 ideas in one spreadsheet, to sort by field, story type, year and proof</li><li>Type your product once, and a prompt for every idea fills itself in</li><li>All ${D.length} stories in a table: what each one proved, what it didn’t, and every source</li><li>The 30 templates, with room for your version</li></ul><p>${ok?'Pay once and download it straight away. It opens in Excel and Google Sheets. Gumroad takes the payment, and may add tax where you live.':'Pay once. The checkout is not connected yet, so you can’t pay today.'}</p>${ok?`<a class="box" href="${BUY}?wanted=true">Get the pass for $29</a>`:'<button class="box" type="button" disabled>Checkout not connected yet</button>'}</article></div>`)};

return {warm,strategist,ask,templates,sources,proof,connect,pass,saved,submit,about};
};
