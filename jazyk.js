/* Spoločný modul pre všetky stránky: voľba jazyka (slovenčina, angličtina) cez vlajky vpravo hore.
   Slovenský text je priamo na mieste, anglický hneď vedľa neho:
   - v HTML ako data-en="…" (obsah prvku) alebo data-en-atribút="…" (napr. data-en-placeholder),
   - v skripte ako tr('slovensky','anglicky').
   Po prepnutí sa stránka načíta znova; rozpracovaný príklad sa prenesie cez drz() a stav(). */
{
const KEY='mat-jazyk',STAV='mat-jazyk-stav';
const ulozeny=()=>{try{return localStorage.getItem(KEY)==='en'?'en':'sk'}catch(e){return'sk'}};
let kod=ulozeny();
const tr=(sk,en)=>kod==='en'?en:sk;
/* matematický zápis v angličtine: 3,5 · 2 : 7 -> 3.5 × 2 ÷ 7 */
const zn=s=>kod==='en'?String(s).replace(/·/g,'×').replace(/ : /g,' ÷ ').replace(/(\d),(?=\d)/g,'$1.'):String(s);
/* výsledok funkcie v oboch jazykoch naraz: [slovensky, anglicky] */
function oba(f){const k=kod;try{return['sk','en'].map(x=>{kod=x;return f()})}finally{kod=k}}

/* ---------- prenos rozpracovaného stavu cez prepnutie ---------- */
const zdroje={};
let prenos={};
try{const p=JSON.parse(sessionStorage.getItem(STAV));sessionStorage.removeItem(STAV);if(p&&p.kde===location.pathname)prenos=p.data}catch(e){}
function prepni(k){
 if(k===kod)return;
 const data={};for(const n in zdroje)data[n]=zdroje[n]();
 try{localStorage.setItem(KEY,k);sessionStorage.setItem(STAV,JSON.stringify({kde:location.pathname,data}))}catch(e){}
 location.reload();
}

/* ---------- vlajky (SVG, lebo Windows vlajkové emoji nezobrazuje) ---------- */
const obr=s=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 30">${s}</svg>`);
const STIT='M7.5 6.5H20.5V14.5C20.5 19.5 17.5 22.5 14 24.2 10.5 22.5 7.5 19.5 7.5 14.5Z';
const SK=obr(`<path fill="#fff" d="M0 0h45v30H0z"/><path fill="#0b4ea2" d="M0 10h45v20H0z"/><path fill="#ee1c25" d="M0 20h45v10H0z"/><clipPath id="s"><path d="${STIT}"/></clipPath><path fill="#ee1c25" d="${STIT}"/><g clip-path="url(#s)"><g fill="#0b4ea2"><circle cx="9.7" cy="21" r="3.2"/><circle cx="18.3" cy="21" r="3.2"/><circle cx="14" cy="20.6" r="3.7"/></g><path fill="#fff" d="M13.2 8.3h1.6v2h2.4v1.5h-2.4v2h3.4v1.6h-3.4v3h-1.6v-3H9.8v-1.6h3.4v-2h-2.4v-1.5h2.4z"/></g><path fill="none" stroke="#fff" stroke-width="1.1" d="${STIT}"/>`);
const EN=obr('<path fill="#012169" d="M0 0h45v30H0z"/><path stroke="#fff" stroke-width="6" d="M0 0l45 30M45 0L0 30"/><clipPath id="u"><path d="M22.5 15H45v15zM22.5 15v15H0zM22.5 15H0V0zM22.5 15V0H45z"/></clipPath><path clip-path="url(#u)" stroke="#c8102e" stroke-width="4" d="M0 0l45 30M45 0L0 30"/><path stroke="#fff" stroke-width="10" d="M22.5 0v30M0 15h45"/><path stroke="#c8102e" stroke-width="6" d="M22.5 0v30M0 15h45"/>');
const vlajky=()=>`<div class="jz" role="group" aria-label="${tr('Jazyk','Language')}">${[['sk','Slovensky',SK],['en','English',EN]].map(([k,t,o])=>`<button type="button" data-jazyk="${k}" lang="${k}" title="${t}" aria-label="${t}" aria-pressed="${k===kod}"><img src="${o}" alt="" width="36" height="24"></button>`).join('')}</div>`;
document.head.insertAdjacentHTML('beforeend',`<style>
.jz{display:flex;gap:4px}
.jz.jz.jz button{display:grid;place-items:center;width:48px;min-width:0;height:44px;min-height:0;padding:0;border:2px solid transparent;border-radius:10px;background:transparent;color:inherit;cursor:pointer}
.jz.jz.jz button[aria-pressed=true]{border-color:currentColor}
.jz.jz.jz button:focus-visible{outline:3px solid #ffb400;outline-offset:2px}
.jz img{display:block;width:36px;height:24px;border-radius:3px;box-shadow:0 0 0 1px rgba(0,0,0,.25)}
.jz button[aria-pressed=false] img{opacity:.7}
.jz button:hover img{opacity:1}
</style>`);

/* ---------- stránka ---------- */
document.documentElement.lang=kod;
if(kod==='en')for(const e of document.querySelectorAll('*'))for(const a of [...e.attributes]){
 if(a.name==='data-en')e.textContent=a.value;
 else if(a.name.startsWith('data-en-'))e.setAttribute(a.name.slice(8),a.value);
}
document.querySelectorAll('.mt-bar').forEach(b=>b.insertAdjacentHTML('beforeend',vlajky()));
document.addEventListener('click',e=>{const b=e.target.closest('[data-jazyk]');if(b)prepni(b.dataset.jazyk)});
/* návrat tlačidlom Späť na stránku zapamätanú v inom jazyku */
addEventListener('pageshow',e=>{if(e.persisted&&ulozeny()!==kod)location.reload()});

window.JAZYK={tr,zn,oba,vlajky,drz:(n,f)=>{zdroje[n]=f},stav:n=>prenos[n]};
}
