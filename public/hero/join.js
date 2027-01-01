/* The email ask. Substack confirms every signup on its own page, so this opens it with the email filled in.
   It appears by itself only once: after a visitor finishes their first story. */
(()=>{
const d=document.getElementById('join'),$=q=>d.querySelector(q),X='https://x.com/_biggids',SUB='https://gidsletter.substack.com/subscribe';
const read=()=>{try{return localStorage.getItem('tc-pop')}catch(e){return null}},mark=v=>{seen=v;try{localStorage.setItem('tc-pop',v)}catch(e){}};
let seen=read(),by='popup';
const open=how=>{by=how;$('.jm').textContent='';$('form').hidden=false;$('.jn').textContent='Maybe later';if(!d.open)d.showModal()};
$('.jx').onclick=()=>d.close();$('.jn').onclick=()=>d.close();
d.addEventListener('click',e=>{if(e.target===d)d.close()});
d.addEventListener('close',()=>{if(!seen)mark('later')});
$('form').onsubmit=e=>{e.preventDefault();const v=$('#je').value.trim(),m=$('.jm');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){m.textContent='That email looks off. Mind checking it?';$('#je').focus();return}
  const u=SUB+'?email='+encodeURIComponent(v)+'&utm_source=readthecollectors&utm_medium='+by,w=window.open(u,'_blank');if(w)try{w.opener=null}catch(x){}
  const a=(h,t)=>{const l=document.createElement('a');l.href=h;l.target='_blank';l.rel='noopener';l.textContent=t;return l};
  m.replaceChildren(...(w?['Almost there: tap Subscribe on the Substack tab that just opened.']:['Almost there: ',a(u,'confirm on Substack'),'.']),' I also tell a story every day on X: ',a(X,'@_biggids'),'.');
  $('form').hidden=true;$('.jn').textContent='Back to the stories';mark('joined')};
document.addEventListener('click',e=>{const a=e.target.closest('a[href="#join"]');if(a){e.preventDefault();open('footer')}});
if(seen||/[?&]nopop/.test(location.search))return;
/* finished = at least 20 seconds on the story and read past the ideas to steal, or left after most of it */
const MIN=20,MOST=.6;let at='',secs=0,far=0,ready=false;
const t=setInterval(()=>{if(seen=seen||read()){clearInterval(t);return}if(document.hidden||d.open)return;
  if(location.hash!==at){if(secs>=MIN&&far>=MOST)ready=true;at=location.hash;secs=0;far=0}
  const end=at.startsWith('#story-')&&document.querySelector('#main .use');
  if(!ready&&end){secs++;const y=scrollY+innerHeight*.6;far=Math.max(far,y/(scrollY+end.getBoundingClientRect().top));if(secs>=MIN&&far>=1)ready=true}
  if(ready&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){clearInterval(t);open('popup')}},1000)})();
