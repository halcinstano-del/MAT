/* Spoločný modul pre všetky aplikácie: preskúšanie na 10 príkladoch, záznam aktivity a súhrn učenia.
   Aktivita sa ukladá iba v prehliadači žiaka (localStorage), nikam sa neodosiela. */
{
const KEY='mat-aktivita',POCET=10,PAUZA=3*3600e3;
const {tr,oba}=JAZYK;
const APPS={rovnice:tr('Rovnice na váhach','Equations on a balance scale'),nasobenie:tr('Násobenie','Multiplication'),delenie:tr('Delenie','Division'),zlomky:tr('Zlomky','Fractions'),pomer:tr('Pomer a úmernosť','Ratio and proportion'),percenta:tr('Percentá','Percentages'),utvary:tr('Obvod a obsah','Perimeter and area')};
/* text uložený v oboch jazykoch [sk, en]; staršie záznamy sú len po slovensky */
const tx=a=>Array.isArray(a)?tr(...a):a,qt=q=>q.txt?tx(q.txt):q;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pl=(n,a,b,c)=>n+' '+(n===1?a:n>=2&&n<=4?b:c);
const pr=n=>tr(pl(n,'príklad','príklady','príkladov'),n+(n===1?' question':' questions'));
const cas=ms=>{const s=Math.max(0,Math.round(ms/1000)),m=Math.floor(s/60);return m>=60?`${Math.floor(m/60)} h ${m%60} min`:m?`${m} min ${s%60} s`:`${s} s`};
const pct=(a,b)=>b?Math.round(100*a/b):0;

/* ---------- pomôcky pre aplikácie ---------- */
const fr=(a,b)=>`<span class="mt-fr"><span>${a}</span><span>${b}</span></span>`;
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[rnd(0,a.length-1)];
/* text -> {n,d}, alebo null, ak to nie je číslo; zlomok a/b len keď je povolený */
function num(s,zlomok){
 s=String(s??'').replace(/\s+/g,'').replace(/[−–—]/g,'-').replace(/\./g,',');
 let m=s.match(/^(-?)(\d{1,10})(?:,(\d{1,6}))?$/);
 if(m){const f=m[3]||'',n=+(m[2]+f);return{n:m[1]&&n?-n:n,d:10**f.length}}
 m=zlomok&&s.match(/^(-?)(\d{1,7})\/(-?)(\d{1,7})$/);
 if(m&&+m[4]){const n=+m[2];return{n:n&&!!m[1]!==!!m[3]?-n:n,d:+m[4]}}
 return null;
}
const same=(a,n,d=1)=>a.n*d===n*a.d;

/* ---------- uložená aktivita ---------- */
let mem=null;
const fresh=()=>({start:Date.now(),last:Date.now(),ended:0,prac:{},tests:[],run:null});
function read(){
 let s=mem;
 try{s=JSON.parse(localStorage.getItem(KEY))||mem}catch(e){}
 if(!s||!s.tests||!s.prac||Date.now()-s.last>PAUZA)s=fresh();
 return s;
}
function write(s){s.last=Date.now();mem=s;try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
const change=f=>{const s=read(),r=f(s);write(s);return r};

/* vyriešený príklad mimo preskúšania */
function practice(app,{err=0,help=0}={}){
 change(s=>{const p=s.prac[app]??={n:0,clean:0,err:0,help:0};p.n++;p.err+=err;p.help+=help;if(!err&&!help)p.clean++});
}
/* prezretý príklad (aplikácia, kde sa postup iba sleduje) */
function seen(app,key){change(s=>{const p=s.prac[app]??={seen:[]};if(!p.seen.includes(key))p.seen.push(key)})}

/* uzavrie rozpracované preskúšanie; nezodpovedané príklady ostanú bez odpovede */
function closeRun(s){
 const r=s.run;s.run=null;
 if(!r||!r.q.some(q=>'ok' in q))return null;
 r.end=Date.now();s.tests.push(r);return r;
}
const good=t=>t.q.filter(q=>q.ok).length;

/* ---------- okno ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>
.mt-bar{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-bottom:6px}
.mt-bar .home{margin-right:auto}.mt-in{position:relative}.mt-in>.jz{justify-self:end;margin-bottom:-12px}
@media(max-width:600px){.mt-bar .home{flex:1 1 calc(100% - 120px)}.mt-bar .home~.jz{order:1}.mt-bar .home~button{order:2}}
.mt-bar button,.mt-back{font:inherit;font-weight:800;font-size:16px;line-height:1.2;min-height:44px;padding:8px 16px;border-radius:12px;border:2px solid #fff;background:transparent;color:#fff;cursor:pointer}
.mt-bar button.mt-p,.mt-bar button.mt-p:hover{background:#fff;color:#1d3fae}
.mt-bar button:hover{background:rgba(255,255,255,.16)}
.mt-bar button:focus-visible,.mt-back:focus-visible{outline:3px solid #ffb400;outline-offset:2px}
.mt-back{position:fixed;left:16px;bottom:16px;z-index:20;background:#1d3fae;box-shadow:0 4px 18px rgba(0,0,0,.35)}
.mt-fr{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.15;margin:0 .12em;font-size:.82em}
.mt-fr>span{padding:0 .25em}.mt-fr>span:first-child{border-bottom:.09em solid currentColor}
dialog.mt{--bg:light-dark(#fff,#10152a);--ink:light-dark(#141d3a,#e9edff);--mut:light-dark(#4b5678,#aab4d6);--soft:light-dark(#eff3fd,#1b2340);--line:light-dark(#c9d3ea,#3a456c);--co:light-dark(#1d3fae,#9db4ff);--on:light-dark(#fff,#10152a);--ok:light-dark(#0f7040,#5fd69a);--bad:light-dark(#b3202e,#ff8a94);
position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:var(--bg);color:var(--ink);overflow:auto;overscroll-behavior:contain;font-size:17px;line-height:1.5}
.mt-in{max-width:820px;margin:0 auto;padding:clamp(20px,4vw,44px) max(16px,4vw) 48px;display:grid;grid-template-columns:minmax(0,1fr);gap:20px}
.mt h2{font-size:clamp(28px,5vw,40px);line-height:1.1;margin:0;color:inherit;font-weight:700}
.mt h2:focus{outline:0}
.mt h3{font-size:20px;line-height:1.2;margin:8px 0 0;color:inherit;font-weight:700}
.mt p{margin:0;max-width:66ch}
.mt .mt-m{color:var(--mut);font-size:16px}
.mt button{font:inherit;font-weight:700;font-size:17px;line-height:1.2;min-height:48px;width:auto;padding:10px 18px;border-radius:12px;border:2px solid var(--co);background:transparent;color:var(--co);cursor:pointer}
.mt button.mt-p{background:var(--co);color:var(--on)}
.mt button.mt-s{min-height:44px;padding:6px 12px;font-size:15px}
.mt :is(button,input):focus-visible{outline:3px solid #ffb400;outline-offset:2px}
.mt-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.mt fieldset{border:0;margin:0;padding:0;display:grid;gap:8px}
.mt legend{font-weight:700;padding:0;margin-bottom:8px}
.mt-opt{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:8px}
.mt-opt label{display:flex;gap:10px;align-items:center;min-height:48px;padding:10px 14px;border:2px solid var(--line);border-radius:12px;cursor:pointer;color:var(--ink);font-size:16px;font-weight:600;line-height:1.3}
.mt-opt label:has(:checked){border-color:var(--co);background:var(--soft)}
.mt-opt label:has(:focus-visible){outline:3px solid #ffb400;outline-offset:2px}
.mt-opt input{width:20px;height:20px;min-height:0;margin:0;padding:0;flex:none;accent-color:var(--co)}
.mt-opt small{display:block;font-size:14px;font-weight:400;color:var(--mut)}
.mt-dots{display:grid;grid-template-columns:repeat(${POCET},minmax(0,1fr));gap:5px;list-style:none;margin:0;padding:0}
.mt-dots li{height:28px;border-radius:7px;background:var(--soft);display:grid;place-items:center;font-size:14px;font-weight:700;color:var(--mut)}
.mt-dots .cur{box-shadow:inset 0 0 0 2px var(--co);color:var(--co)}
.mt-dots .ok{background:var(--ok);color:var(--on)}.mt-dots .bad{background:var(--bad);color:var(--on)}
.mt-q{display:flex;flex-wrap:wrap;gap:12px 14px;align-items:center;font-size:clamp(26px,5.4vw,40px);font-weight:700;line-height:1.3;padding:12px 0}
.mt-q label{font:inherit;color:inherit;display:inline-flex;align-items:center;gap:10px}
.mt-q input{font:inherit;font-size:28px;font-weight:700;width:7.2em;max-width:100%;min-height:56px;padding:4px 12px;border:2px solid var(--co);border-radius:12px;background:var(--bg);color:var(--ink);text-align:left}
.mt-q .mt-eq{flex-basis:100%}
.mt-q .mt-xf{width:5.4em}
.mt-q .mt-ff{display:inline-grid;gap:6px;justify-items:center}
.mt-ff input{width:3.8em;text-align:center}.mt-ff i{height:3px;width:100%;background:var(--ink)}
.mt-q input:disabled{opacity:1;border-color:var(--line)}
.mt-fb{min-height:1.5em;font-weight:700;font-size:20px}
.mt .ok-t{color:var(--ok)}.mt .bad-t{color:var(--bad)}
.mt-score{font-size:clamp(52px,12vw,84px);line-height:1;font-weight:700;color:var(--co)}
.mt-stats{display:flex;flex-wrap:wrap;gap:12px 32px;margin:0}
.mt-stats div{display:flex;flex-direction:column-reverse}.mt-stats dt{color:var(--mut);font-size:15px}.mt-stats dd{margin:0;font-size:26px;font-weight:700;line-height:1.2}
.mt-list{list-style:none;margin:0;padding:0;display:grid}
.mt-list li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:12px 0;border-top:1px solid var(--line);font-size:17px}
.mt-list .mt-ex{font-size:20px;font-weight:700}
.mt-list small{display:block;font-size:15px;color:var(--mut)}
.mt-meter{height:10px;border-radius:5px;background:var(--soft);overflow:hidden;margin-top:6px;grid-column:1/-1}
.mt-meter i{display:block;height:100%;background:var(--co)}
</style>`);
const dlg=document.createElement('dialog');dlg.className='mt';
document.body.append(dlg);
dlg.addEventListener('keydown',e=>e.stopPropagation()); /* aplikácia pod oknom nesmie reagovať na klávesy */
let A=null,onEsc=null,back=null;
/* čo je práve otvorené, aby sa to po prepnutí jazyka otvorilo znova */
let kde=null;
const poradie=t=>read().tests.findIndex(x=>x.start===t.start);
JAZYK.drz('okno',()=>dlg.open||back?{...kde,vals:[...dlg.querySelectorAll('form input')].map(n=>n.value)}:null);
function screen(html,acts,esc_){
 dlg.innerHTML=`<div class="mt-in">${JAZYK.vlajky()}${html}</div>`;onEsc=esc_;
 dlg.onclick=e=>{const b=e.target.closest('[data-act]');if(b)acts[b.dataset.act]?.(b)};
 if(!dlg.open)dlg.showModal();
 dlg.scrollTop=0;
 const h=dlg.querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true});
}
const hide=()=>dlg.close();
dlg.addEventListener('cancel',e=>{e.preventDefault();(onEsc||hide)()});
const btn=(act,t,c='')=>`<button type="button" data-act="${act}" class="${c}">${t}</button>`;

/* ---------- výber preskúšania ---------- */
let sel={mode:'typ',t:null,l:0};
function setup(){
 back?.remove();back=null;
 const T=A.types,L=A.levels;kde={v:'setup',sel};
 if(!T.some(t=>t.id===sel.t))sel.t=T[0].id;
 const rad=(name,val,on,txt)=>`<label><input type="radio" name="${name}" value="${val}"${on?' checked':''}><span>${txt}</span></label>`;
 screen(`<h2>${tr('Preskúšanie','Test')}: ${tx(A.name)}</h2>
 <p>${tr(`Čaká ťa ${POCET} náhodných príkladov. Počítaj na papieri a napíš výsledok. Na každý príklad máš jeden pokus.`,`There are ${POCET} random questions. Work on paper and type in the result. You have one attempt at each question.`)}</p>
 <fieldset><legend>${tr('Ako sa chceš preskúšať?','How do you want to be tested?')}</legend><div class="mt-opt">
 ${rad('mt-mode','typ',sel.mode==='typ',tr('Jeden typ príkladov<small>vyberieš si typ aj náročnosť</small>','One type of question<small>you choose the type and the difficulty</small>'))}
 ${rad('mt-mode','grad',sel.mode==='grad',`${tr('Od ľahkých po ťažké','From easy to hard')}<small>${A.gradTxt?tx(A.gradTxt):tr('postupne zo všetkých typov','all types, one after another')}</small>`)}</div></fieldset>
 <div id="mt-typ" style="display:grid;gap:20px"${sel.mode==='grad'?' hidden':''}>
 <fieldset><legend>${tr('Typ príkladu','Type of question')}</legend><div class="mt-opt">${T.map(t=>rad('mt-t',t.id,t.id===sel.t,tx(t.name))).join('')}</div></fieldset>
 <fieldset><legend>${tr('Náročnosť','Difficulty')}</legend><div class="mt-opt">${L.map((l,i)=>rad('mt-l',i,i===sel.l,tx(l))).join('')}</div></fieldset></div>
 <div class="mt-row">${btn('go',tr('Začať preskúšanie','Start the test'),'mt-p')}${btn('x',tr('Zavrieť','Close'))}</div>`,{go:begin,x:hide});
 const typ=dlg.querySelector('#mt-typ'),show=()=>typ.style.display=sel.mode==='grad'?'none':'grid';show();
 dlg.querySelector('.mt-in').addEventListener('change',e=>{
  const i=e.target;
  if(i.name==='mt-mode'){sel.mode=i.value;show()}
  if(i.name==='mt-t')sel.t=i.value;
  if(i.name==='mt-l')sel.l=+i.value;
 });
}
function begin(){
 const plan=sel.mode==='grad'?A.grad:Array(POCET).fill([sel.t,sel.l]),was=new Set(),q=[];
 for(const [t,l] of plan){
  let p,k,n=0;do{p=A.gen(t,l);k=t+JSON.stringify(p)}while(was.has(k)&&n++<300);
  was.add(k);q.push({t,p,txt:oba(()=>({tn:tx(A.types.find(x=>x.id===t).name),ln:tx(A.levels[l]),...A.ask(t,p)}))});
 }
 const name=oba(()=>sel.mode==='grad'?tr('Od ľahkých po ťažké','From easy to hard'):`${tx(q[0].txt).tn}, ${tx(A.levels[sel.l]).toLowerCase()}`);
 change(s=>{closeRun(s);s.run={app:A.id,name,start:Date.now(),q}});
 ask();
}

/* ---------- priebeh ---------- */
const field=(f,i)=>f.kind==='frac'
 ?`<span class="mt-ff"><input data-f="${i}" data-part="0" inputmode="numeric" autocomplete="off" aria-label="${tr('Čitateľ','Numerator')}"><i></i><input data-f="${i}" data-part="1" inputmode="numeric" autocomplete="off" aria-label="${tr('Menovateľ','Denominator')}"></span>`
 :`<label>${f.l||''}<input data-f="${i}"${f.kind==='x'?' class="mt-xf"':''} inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="${f.a||tr('Výsledok','Result')}"></label>${f.kind==='x'?`${btn('neg','−','mt-s')}${btn('div','/','mt-s')}`:''}`;
/* i a vals: návrat k tomu istému príkladu po prepnutí jazyka */
function ask(i,vals){
 const r=read().run;if(!r)return setup();
 i??=r.q.findIndex(q=>!('ok' in q));if(!r.q[i])return finish();
 const q=r.q[i],x=qt(q),last=r.q.every((y,j)=>j===i||'ok' in y);
 kde={v:'ask',i};
 const dots=()=>r.q.map((x,j)=>`<li class="${'ok' in x?(x.ok?'ok':'bad'):j===i?'cur':''}" aria-label="${tr(`${j+1}. príklad`,`Question ${j+1}`)}${'ok' in x?(x.ok?tr(', správne',', correct'):tr(', nesprávne',', incorrect')):''}">${'ok' in x?(x.ok?'✓':'✗'):j+1}</li>`).join('');
 screen(`<h2>${tr(`Príklad ${i+1} z ${r.q.length}`,`Question ${i+1} of ${r.q.length}`)}</h2>
 <ol class="mt-dots">${dots()}</ol>
 <p class="mt-m">${x.tn} · ${x.ln.toLowerCase()}</p>
 <form style="display:grid;gap:14px" novalidate><p>${x.task}</p>
 <div class="mt-q"><span${x.f[0].kind==='x'?' class="mt-eq"':''}>${x.q}</span>${x.f.map(field).join('')}</div>
 <div class="mt-fb" aria-live="polite"></div>
 <div class="mt-row"><button class="mt-p" type="submit">${tr('Skontrolovať','Check')}</button>${btn('quit',tr('Ukončiť preskúšanie','End the test'))}</div></form>`,
 {quit,next:()=>ask(),done:finish,cont:()=>{dlg.querySelector('#mt-conf').remove();dlg.querySelector('form').style.display='grid'},
  neg:()=>ins('−'),div:()=>ins('/')},quit);
 const form=dlg.querySelector('form'),inp=[...form.querySelectorAll('input')],fb=form.querySelector('.mt-fb');
 function ins(c){const e=inp[0];if(e.disabled)return;if(c==='−')e.value=/^[-−]/.test(e.value)?e.value.slice(1):'−'+e.value;else if(!e.value.includes('/'))e.value+='/';e.focus()}
 function quit(){
  if(dlg.querySelector('#mt-conf'))return;
  const n=read().run?.q.filter(x=>'ok' in x).length||0;
  if(!n){change(s=>{s.run=null});return setup()}
  if(n===r.q.length)return finish();
  form.style.display='none';
  form.insertAdjacentHTML('afterend',`<div id="mt-conf" style="display:grid;gap:14px"><p><b>${tr('Ukončiť preskúšanie už teraz?','End the test now?')}</b> ${tr('Príklady bez odpovede sa vo výsledku počítajú ako nesprávne.','Questions without an answer count as incorrect.')}</p><div class="mt-row">${btn('cont',tr('Pokračovať v preskúšaní','Continue the test'),'mt-p')}${btn('done',tr('Ukončiť a vyhodnotiť','End and see the result'))}</div></div>`);
  dlg.querySelector('#mt-conf button').focus();
 }
 inp[0].focus({preventScroll:true});
 let done=false;
 form.onsubmit=e=>{
  e.preventDefault();if(done)return;
  const v=x.f.map((f,j)=>{const h=inp.filter(n=>+n.dataset.f===j).map(n=>n.value.trim());return f.kind==='frac'?h:h[0]});
  const res=A.check(q.t,q.p,v);
  if(res===null){fb.className='mt-fb bad-t';fb.textContent=x.f.some(f=>f.kind==='frac')?tr('Napíš čitateľa aj menovateľa ako celé čísla. Pokus sa ešte nezapočítal.','Write the numerator and the denominator as whole numbers. This did not count as an attempt.'):tr('Napíš výsledok ako číslo. Pokus sa ešte nezapočítal.','Write the result as a number. This did not count as an attempt.');(inp.find(n=>!n.value)||inp[0]).focus();return}
  done=true;
  q.ok=res;q.vals=inp.map(n=>n.value);q.ans=oba(()=>qt(q).f.map((f,j)=>f.kind==='frac'?(v[j][1]?fr(esc(v[j][0]),esc(v[j][1])):esc(v[j][0])):(j&&f.l?f.l+' ':'')+esc(v[j])).join(' '));
  change(s=>{if(s.run)s.run.q[i]=q});
  odpoved();
 };
 function odpoved(){
  const res=q.ok;done=true;
  inp.forEach(n=>n.disabled=true);
  dlg.querySelector('.mt-dots').innerHTML=dots();
  fb.className='mt-fb '+(res?'ok-t':'bad-t');
  fb.innerHTML=res?tr('Správne!','Correct!'):`${tr('Nesprávne. Správny výsledok:','Incorrect. The correct answer is:')} ${x.sol}`;
  const s=form.querySelector('[type=submit]');s.type='button';s.dataset.act=last?'done':'next';s.textContent=last?tr('Vyhodnotiť preskúšanie','See the result'):tr('Ďalší príklad','Next question');
  if(last)form.querySelector('[data-act=quit]').remove();
  s.focus();
 }
 if('ok' in q)vals=q.vals;
 if(vals)inp.forEach((n,j)=>n.value=vals[j]??'');
 if('ok' in q)odpoved();
}
function finish(){const t=change(closeRun);if(t)result(t);else setup()}

/* ---------- vyhodnotenie preskúšania ---------- */
const verdict=p=>p>=90?tr('Výborne, toto už vieš!','Excellent, you know this!'):p>=75?tr('Veľmi dobre, chýba už len kúsok.','Very good, you are nearly there.'):p>=50?tr('Dobrý základ. Pozri si chyby a skús to znova.','A good start. Look at your mistakes and try again.'):tr('Toto treba ešte precvičiť. Pozri si postupy a skús to znova.','This needs more practice. Look at the solutions and try again.');
function byType(tests){
 const m=new Map();
 for(const t of tests)for(const q of t.q){const k=t.app+q.t,o=m.get(k)||{app:t.app,tn:qt(q).tn,ok:0,n:0};o.n++;if(q.ok)o.ok++;m.set(k,o)}
 return[...m.values()];
}
const meters=(a,app)=>`<ul class="mt-list">${a.map(o=>`<li><span>${o.tn}${app?`<small>${APPS[o.app]}</small>`:''}</span><b>${o.ok} ${tr('z','of')} ${o.n} (${pct(o.ok,o.n)} %)</b><div class="mt-meter"><i style="width:${pct(o.ok,o.n)}%"></i></div></li>`).join('')}</ul>`;
function result(t,from){
 const g=good(t),n=t.q.length,un=t.q.filter(q=>!('ok' in q)).length,p=pct(g,n),types=byType([t]),mine=A&&A.id===t.app&&!from;
 const leave=from||hide;kde={v:'result',i:poradie(t),sum:!!from};
 screen(`<h2>${tr('Vyhodnotenie preskúšania','Test result')}</h2><p class="mt-m">${APPS[t.app]} · ${tx(t.name)}</p>
 <div class="mt-score">${p} %</div><p><b>${verdict(p)}</b></p>
 <dl class="mt-stats"><div><dt>${tr('správne','correct')}</dt><dd>${g} ${tr('z','of')} ${n}</dd></div><div><dt>${tr('nesprávne','incorrect')}</dt><dd>${n-g-un}</dd></div>${un?`<div><dt>${tr('bez odpovede','no answer')}</dt><dd>${un}</dd></div>`:''}<div><dt>${tr('čas','time')}</dt><dd>${cas(t.end-t.start)}</dd></div></dl>
 <div class="mt-row">${from?btn('x',tr('Späť na súhrn','Back to the summary'),'mt-p'):btn('new',tr('Nové preskúšanie','New test'),'mt-p')+btn('x',tr('Späť k učeniu','Back to learning'))+btn('end',tr('Ukončiť učenie','Finish learning'))}</div>
 ${types.length>1?`<h3>${tr('Úspešnosť podľa typu','Results by type')}</h3>${meters(types)}`:''}
 <h3>${tr('Príklady','Questions')}</h3><ul class="mt-list">${t.q.map((q,i)=>`<li><div><span class="mt-ex">${i+1}. ${qt(q).full}</span><small>${'ok' in q?(q.ok?`<b class="ok-t">✓ ${tr('správne','correct')}</b>`:`<b class="bad-t">✗ ${tr('tvoja odpoveď','your answer')}: ${tx(q.ans)}</b>`):tr('<b>bez odpovede</b>','<b>no answer</b>')}</small></div>${mine?`<button type="button" class="mt-s" data-act="open" data-i="${i}">${tr('Pozrieť postup','See the solution')}</button>`:''}</li>`).join('')}</ul>`,
 {new:setup,x:leave,end,open:b=>{
  const q=t.q[+b.dataset.i];hide();A.open(q.t,q.p);scrollTo(0,0);spat(t);
 }},leave);
}
function spat(t){
 kde={v:'back',i:poradie(t)};
 back?.remove();back=document.createElement('button');back.type='button';back.className='mt-back';back.textContent=tr('← Späť na vyhodnotenie','← Back to the result');
 back.onclick=()=>{back.remove();back=null;result(t)};document.body.append(back);
}

/* ---------- ukončenie učenia a súhrn ---------- */
function end(){change(s=>{closeRun(s);s.ended=Date.now()});summary()}
function summary(){
 back?.remove();back=null;kde={v:'summary'};
 const s=read(),T=s.tests,ex=T.reduce((a,t)=>a+t.q.length,0),ok=T.reduce((a,t)=>a+good(t),0),p=pct(ok,ex);
 const P=Object.entries(s.prac),solved=P.reduce((a,[,x])=>a+(x.n||0),0),viewed=P.reduce((a,[,x])=>a+(x.seen?.length||0),0);
 const types=byType(T).sort((a,b)=>a.ok/a.n-b.ok/b.n),weak=types.filter(o=>o.ok/o.n<.75),strong=types.filter(o=>o.ok/o.n>=.75);
 const line=([id,x])=>`<li><span>${APPS[id]}${x.n?`<small>${tr('bez chyby a pomoci','without mistakes or hints')}: ${x.clean} · ${tr('chyby','mistakes')}: ${x.err} · ${tr('pomôcky','hints')}: ${x.help}</small>`:''}</span><b>${x.n?pr(x.n)+tr(' vyriešen'+(x.n===1?'ý':x.n<5?'é':'ých'),' solved'):pr(x.seen.length)+tr(' prezret'+(x.seen.length===1?'ý':x.seen.length<5?'é':'ých'),' viewed')}</b></li>`;
 const none=!T.length&&!P.length;
 screen(`<h2>${tr('Súhrn učenia','Learning summary')}</h2>
 ${none?tr('<p>V tomto učení ešte nie je žiadna dokončená úloha. Vyrieš príklad alebo sa preskúšaj a potom sa sem vráť.</p>','<p>There are no finished tasks yet. Solve a problem or take a test and then come back here.</p>')
 :`${T.length?`<div><div class="mt-score">${p} %</div><p class="mt-m">${tr('celková úspešnosť v preskúšaniach','overall test score')}</p></div><p><b>${verdict(p)}</b></p>`:tr('<p>Príklady máš precvičené. Úspešnosť v percentách uvidíš, keď sa aj preskúšaš.</p>','<p>You have practised. Take a test to see your score as a percentage.</p>')}
 <dl class="mt-stats"><div><dt>${tr('trvanie učenia','learning time')}</dt><dd>${cas((s.ended||Date.now())-s.start)}</dd></div>${T.length?`<div><dt>${tr('preskúšania','tests')}</dt><dd>${T.length}</dd></div><div><dt>${tr('správne v preskúšaniach','correct in tests')}</dt><dd>${ok} ${tr('z','of')} ${ex}</dd></div>`:''}${solved?`<div><dt>${tr('precvičené príklady','problems practised')}</dt><dd>${solved}</dd></div>`:''}${viewed?`<div><dt>${tr('prezreté príklady','examples viewed')}</dt><dd>${viewed}</dd></div>`:''}</dl>`}
 <div class="mt-row">${btn('cont',tr('Pokračovať v učení','Continue learning'),none?'mt-p':'')}${none?'':btn('new',tr('Začať nové učenie','Start again'),'mt-p')}</div>
 ${none?'':tr('<p class="mt-m">Nové učenie začne s prázdnym súhrnom, tento sa vymaže.</p>','<p class="mt-m">Starting again clears this summary.</p>')}
 ${weak.length?`<h3>${tr('Treba ešte precvičiť','Needs more practice')}</h3>${meters(weak,1)}`:''}
 ${strong.length?`<h3>${tr('Toto ti ide','You are good at this')}</h3>${meters(strong.reverse(),1)}`:''}
 ${T.length?`<h3>${tr('Preskúšania','Tests')}</h3><ul class="mt-list">${T.map((t,i)=>`<li><span>${APPS[t.app]}<small>${tx(t.name)} · ${good(t)} ${tr('z','of')} ${t.q.length} · ${pct(good(t),t.q.length)} % · ${cas(t.end-t.start)}</small></span><button type="button" class="mt-s" data-act="det" data-i="${i}">${tr('Podrobnosti','Details')}</button></li>`).join('')}</ul>`:''}
 ${P.length?`<h3>${tr('Precvičovanie','Practice')}</h3><ul class="mt-list">${P.map(line).join('')}</ul>`:''}`,
 {cont,det:b=>result(T[+b.dataset.i],summary),new:()=>{write(fresh());if(A)location.href='index.html';else hide()}},cont);
 function cont(){change(x=>{x.ended=0});hide()}
}

/* ---------- pripojenie ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-mat]');if(!b)return;if(b.dataset.mat==='end')end();else if(A)setup()});
function init(){
 const s=change(x=>x),w=JAZYK.stav('okno'),t=s.tests[w?.i];
 if(w?.v==='setup'&&A){sel=w.sel;setup()}
 else if(w?.v==='ask'&&s.run)ask(w.i,w.vals);
 else if(w?.v==='result'&&t)result(t,w.sum?summary:undefined);
 else if(w?.v==='back'&&t)spat(t);
 else if(s.ended)summary();
 else if(A&&s.run&&s.run.app===A.id)ask();
}
window.MAT={fr,rnd,pick,num,same,practice,seen,home:init,app(a){A=a;init()}};
}
