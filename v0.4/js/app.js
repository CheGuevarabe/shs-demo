(() => {
'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const MAX=12.6,fr=n=>n.toFixed(1).replace('.',','),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let g3=null;
const nav=$('.top'), menu=$('.menu'), links=$$('#nav a');
function closeMenu(){nav.classList.remove('open'); menu.setAttribute('aria-expanded','false')}
menu.onclick=()=>menu.setAttribute('aria-expanded',nav.classList.toggle('open'));

function active(){
 nav.classList.toggle('solid',scrollY>35);
 const current=links.filter(a=>$(a.hash).getBoundingClientRect().top<=Math.max(100,innerHeight*.34)).pop();
 links.forEach(a=>a===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
}
addEventListener('scroll',active,{passive:true});active();
addEventListener('resize',()=>{active();if(innerWidth>960)closeMenu()});
document.addEventListener('click',e=>{if(!e.target.closest('.top')||e.target.closest('a'))closeMenu()});
addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});

const frames=$$('[data-frame]'), photos=$$('.heroImg');
frames.forEach((b,i)=>b.onclick=()=>{
 frames.forEach((f,j)=>{f.setAttribute('aria-pressed',j===i);photos[j].classList.toggle('chosen',j===i)});
});
const answers=$$('.answers details');
answers.forEach(el=>el.addEventListener('toggle',()=>{if(el.open)answers.forEach(other=>{if(el!==other)other.open=false})}));
$$('[data-service]').forEach(a=>a.onclick=e=>{
 e.preventDefault();const target=answers[Number(a.dataset.service)];
 answers.forEach(d=>d.open=d===target);
 target.querySelector('summary').focus({preventScroll:true});
 if(location.hash!=='#services')try{history.pushState(null,'','#services')}catch{location.hash='services'}
 (innerWidth<=780?target:$('#services')).scrollIntoView({block:'start'});
});
const dialog=$('#modal'),content=$('.content');
function modal(title){$('.modalhead strong').textContent=title;dialog.showModal()}
$('.modalhead button').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.onclose=()=>content.replaceChildren();
$$('[data-yt]').forEach(b=>b.onclick=()=>{
 const id=b.dataset.yt,title=b.dataset.title||b.closest('.film').querySelector('h3').textContent;
 if(location.protocol==='file:'){window.open('https://www.youtube.com/watch?v='+id,'_blank','noopener,noreferrer');return}
 const f=document.createElement('iframe'),link=document.createElement('a');
 f.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0';f.title=title;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
 link.href='https://www.youtube.com/watch?v='+id;link.target='_blank';link.rel='noopener';link.textContent='Ouvrir sur YouTube';
 content.replaceChildren(f,link);modal(title);
});
$$('.draw').forEach(b=>b.onclick=()=>{
 const panel=document.createElement('div'),sheet=b.querySelector('.sheet').cloneNode(true),img=sheet.querySelector('img');
 img.loading='eager';panel.className='viewer';panel.append(sheet);
 const bar=document.createElement('div');bar.className='zoom-tools';
 let zoom=1;
 for(const [text,change] of [['−',-.5],['Taille initiale',0],['+',.5]]){
 const btn=document.createElement('button');btn.textContent=text;btn.setAttribute('aria-label',change>0?'Agrandir':change<0?'Réduire':text);
 btn.onclick=()=>{const x=(panel.scrollLeft+panel.clientWidth/2)/zoom,y=(panel.scrollTop+panel.clientHeight/2)/zoom;zoom=change?clamp(zoom+change,1,4):1;sheet.style.width=(100*zoom)+'%';panel.scrollLeft=x*zoom-panel.clientWidth/2;panel.scrollTop=y*zoom-panel.clientHeight/2};
 bar.append(btn)}
 content.replaceChildren(bar,panel);modal(img.alt);
});
$('#legal').onclick=()=>{content.innerHTML='<p>Carrosserie Technic · BE 0443.665.528<br>Rue des Sandrinettes 9, 7033 Cuesmes, Belgique<br>info@shs-be.com · 065 34 80 54</p><p>Cette maquette présente le système de Haydar Serbes. Les photos et vidéos de l’atelier proviennent de SHS. Les dessins sont extraits des publications de brevets indiquées sur la page.</p><p>Les simulations sont pédagogiques. Les cotes sont fictives et les déformations amplifiées. Les caractéristiques des outils sont celles annoncées par SHS.</p><p>Votre choix de profil reste dans ce navigateur. Les vidéos ne se chargent chez YouTube qu’après un clic. Le formulaire prépare un courriel dans votre messagerie. Aucun message n’est envoyé par cette page.</p>';modal('Mentions légales et confidentialité')};

/* ---------- lecture carrossier / automobiliste ---------- */
function setAud(a) {
  document.documentElement.dataset.aud = a;
  $$('.aud button').forEach(b => b.setAttribute('aria-pressed', b.dataset.set === a));
  try { localStorage.setItem('shs-aud', a); } catch (e) {}
  if (!$('#f-msg').value) $('#f-sujet').value = a === 'pro' ? 'Démonstration pour carrossier' : 'Devis de réparation';
}
$$('.aud button').forEach(b => b.onclick = () => setAud(b.dataset.set));
{ let a = 'part'; try { a = localStorage.getItem('shs-aud') || a; } catch (e) {} setAud(a === 'pro' ? 'pro' : 'part'); }

function hold(el, fn) {
  el.addEventListener('pointerdown', e => { if (e.button) return; try { el.setPointerCapture(e.pointerId); } catch (x) {} fn(true); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) el.addEventListener(n, () => fn(false));
  el.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); fn(true); } });
  el.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fn(false); } });
  el.addEventListener('contextmenu', e => e.preventDefault());
}
const B = { bFx: 2.72, bFz: .5, bFh: .72, bRx: -1.75, bRz: 1.02, bRh: .7, bLx: -.9, bLz: -1.02, bLh: .8 };
const D0 = { dx: -.34, dy: .1, dz: -.16, c: 1 };
const P = { ...B, ...D0, xray: 0, fix: 0, pull: 0, meas: 0, slack: 1, roll: 0, fov: 28, sx: .19, sy: 0, side: 0, front: 1, mini: 0 };
const STEPS = [
  { ...P, lift: .3, px: 1.9, py: 1.7, pz: 10.2, tx: .3, ty: 1.0, tz: 0, fov: 29 },
  { ...P, lift: 1.3, px: 2.3, py: .55, pz: 9.8, tx: .1, ty: 1.55, tz: 0, fov: 31 },
  { ...P, lift: 1.3, fix: 1, px: .9, py: 1.75, pz: 4.9, tx: .0, ty: 1.55, tz: .7, fov: 30, sx: .2 },
  { ...P, lift: 1.0, fix: 1, slack: 0, pull: 1, dx: -.05, dy: .015, dz: -.02, c: .55, px: 1.7, py: 2.5, pz: 8.2, tx: 1.35, ty: 1.5, tz: 0, fov: 31, bFh: .5, side: 1 },
  { ...P, lift: 1.0, fix: 1, xray: 1, mini: 1, dx: -.05, dy: .015, dz: -.02, c: .5, px: .9, py: 3.0, pz: 5.6, tx: 1.25, ty: 1.45, tz: .2, fov: 31 },
  { ...P, lift: 1.0, fix: 1, meas: 1, dx: 0, dy: 0, dz: 0, c: 0, front: 0, px: 7.4, py: 2.1, pz: 3.7, tx: .5, ty: 1.35, tz: .1, fov: 36 }
];
const FREE = { ...P, ...B, lift: .8, fix: 1, px: 2.0, py: 2.6, pz: 11, tx: .75, ty: 1.35, tz: 0, fov: 32, sx: -.16, side: 1 };
const TOOL = { px: 2.2, py: 1.7, pz: 8.6, tx: .1, ty: .02, tz: 0, fov: 36, sx: .2, sy: 0 };
const zoom = (s, f) => ({ ...s, px: s.tx + (s.px - s.tx) * f, py: s.ty + (s.py - s.ty) * f, pz: s.tz + (s.pz - s.tz) * f });

/* essai libre */
const free = { dev: { x: -86, y: 31, z: -44 }, f: 0, ax: null, s: 0, yaw: 0, pitch: 0, xr: false, won: false, wait: 0 };
const dEl = { x: $('#dx'), y: $('#dy'), z: $('#dz') };
const DIR = { 'x1': 'x+', 'x-1': 'x-', 'y1': 'y+', 'y-1': 'y-', 'z1': 'z+', 'z-1': 'z-' };
const FB = {
  'x1': B, 'x-1': { ...B, bRx: .75, bRh: .55 }, 'y1': { ...B, bFx: 2.55, bFz: .5, bFh: 1.3 }, 'y-1': B,
  'z1': { ...B, bRx: 1.98, bRh: .5 }, 'z-1': { ...B, bLx: 2.05, bLh: .5 }
};
function devs() { for (const a of 'xyz') { const v = Math.round(free.dev[a]); dEl[a].textContent = (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); dEl[a].parentElement.classList.toggle('ok', Math.abs(v) <= 2); } }
function verdict(t) { const v = $('#verdict'); if (v.textContent !== t) v.textContent = t; }
$$('.pad button').forEach(b => hold(b, on => {
  b.classList.toggle('on', on);
  if (on) { free.ax = b.dataset.ax; free.s = +b.dataset.s; free.wait = 0; g3 && g3.dir(DIR[free.ax + free.s]); } else if (free.ax === b.dataset.ax && free.s === +b.dataset.s) free.s = 0;
}));
$('#again').onclick = () => { const r = (a, b) => Math.round(mix(a, b, Math.random())); free.dev = { x: -r(55, 95), y: r(18, 36) * (Math.random() < .5 ? -1 : 1), z: -r(24, 50) }; free.won = false; devs(); verdict('Nouveau choc avant droit. Écarts en millimètres.'); g3 && g3.shake(3); };
$('#xray').onclick = e => { free.xr = !free.xr; e.currentTarget.setAttribute('aria-pressed', free.xr); };
function freeTick(dt) {
  free.f = free.s ? Math.min(MAX, free.f + dt * 14) : Math.max(0, free.f - dt * 26);
  if (free.s && free.f > 2.6) {
    const a = free.ax, before = free.dev[a];
    if (free.wait > 0) free.wait -= dt; else {
      const n = clamp(before + free.s * dt * 34 * (free.f / MAX), -120, 120);
      if (before && Math.sign(n) !== Math.sign(before)) { free.dev[a] = 0; free.s = 0; free.wait = 0; } else free.dev[a] = n;
    }
    if (g3 && !calm) g3.shake(.4); devs();
    const all = ['x', 'y', 'z'].every(k => Math.abs(free.dev[k]) <= 2);
    if (all && !free.won) { free.won = true; for (const k of 'xyz') free.dev[k] = 0; devs(); free.s = 0; verdict('Cotes retrouvées. Le châssis est droit.'); g3 && g3.shake(1.6); }
    else if (!all) { free.won = false; const v = free.dev[a]; verdict(Math.abs(v) <= 2 ? 'Cet axe est juste. Relâchez et passez au suivant.' : Math.abs(v) > Math.abs(before) ? 'L\'écart se creuse : tirez dans l\'autre sens.' : 'Ça vient. Gardez la tension.'); }
  }
  $('#ffill').style.transform = `scaleX(${free.f / MAX})`; $('#fton').textContent = fr(free.f) + ' t'; $('.panel .gauge').classList.toggle('hot', free.f > 2);
}
devs();
/* écarteur */
const rodIn = $('#rod'), cutB = $('#cut'); let cut = 1;
cutB.onclick = () => { cut = cut ? 0 : 1; cutB.setAttribute('aria-pressed', !!cut); };
function drawCmp() {
  const o = rodIn.value / 100, Y = '#ffbf23', K = '#373b41', RR = '#ff4b50'; let a = '', b = '';
  const ar = (x, y, l, up) => l < 2 ? '' : `<path d="M${x} ${y}v${up ? -l : l}m-4 ${up ? 5 : -5}l4 ${up ? -5 : 5}l4 ${up ? 5 : -5}" fill="none" stroke="${RR}" stroke-width="2.4"/>`;
  const an = o * 9, tip = Math.sin(an * Math.PI / 180) * 150;
  a += `<path d="M10 55h40" stroke="${K}" stroke-width="12"/><g fill="${Y}"><rect x="50" y="45" width="150" height="9" transform="rotate(${-an} 50 54)"/><rect x="50" y="56" width="150" height="9" transform="rotate(${an} 50 56)"/></g>`;
  a += ar(194, 42 - tip, 26 * o, 1) + ar(194, 68 + tip, 26 * o, 0) + ar(172, 42 - tip * .82, 9 * o, 1) + ar(172, 68 + tip * .82, 9 * o, 0);
  const d = o * 15;
  b += `<path d="M10 55h40" stroke="${K}" stroke-width="12"/><path d="M50 ${49}h${150}v12h-150z" fill="${K}" opacity=".35"/><g fill="${Y}"><rect x="50" y="${41 - d}" width="150" height="9"/><rect x="50" y="${60 + d}" width="150" height="9"/></g>`;
  for (let i = 0; i < 7; i++) b += ar(62 + i * 21, 37 - d, 13 * o, 1) + ar(62 + i * 21, 73 + d, 13 * o, 0);
  $('#sv1').innerHTML = a; $('#sv2').innerHTML = b;
}
rodIn.oninput = () => { drawCmp(); $("#push").textContent=rodIn.value+" %"; }; drawCmp();


const subject=$('#f-sujet'),msg=$('#f-msg'),note=$('#fnote'),copyArea=$('#manualCopy');
function hint(){
 msg.placeholder=/kit|écarteur|démonstration|banc/i.test(subject.value)?'Votre atelier, vos équipements et ce que vous souhaitez voir…':'Modèle de voiture, pièce touchée, circonstances de l’accrochage…';
 copyArea.hidden=true;
}
hint();subject.onchange=hint;
$$('.aud button').forEach(b=>b.addEventListener('click',hint));
$$('[data-profile]').forEach(a=>a.addEventListener('click',()=>{setAud(a.dataset.profile);hint()}));
$$('[data-ask]').forEach(a=>a.addEventListener('click',()=>{subject.value=a.dataset.ask;hint()}));
function message(){
 const f=new FormData($('#form'));
 const body=[f.get('msg'),' ',f.get('nom'),f.get('tel'),f.get('mail')].filter(Boolean).join('\n');
 return {body,title:'SHS · '+subject.value};
}
$('#form').onsubmit=e=>{
 e.preventDefault();
 const {title,body}=message();
 location.href='mailto:info@shs-be.com?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(body);
 note.textContent='Validez l’envoi dans votre messagerie. Si elle ne s’ouvre pas, copiez le message et envoyez-le à info@shs-be.com.';
};
$('#copyMsg').onclick=async()=>{
 if(!$('#form').reportValidity())return;
 const {title,body}=message(),txt=title+'\n\n'+body;
 try{await navigator.clipboard.writeText(txt);note.textContent='Message copié. Collez-le dans un e-mail à info@shs-be.com.'}
 catch{copyArea.value=txt;copyArea.hidden=false;copyArea.focus();copyArea.select();note.textContent='Copiez le texte sélectionné et envoyez-le à info@shs-be.com.'}
};
const stage=$('.stage'),modeButtons=$$('[data-mode]'),modules=$$('.module'),steps=$$('.step');
let mode='banc', phase=0, yaw=0, pitch=0, factor=1, drag=null, loading=false, visible=false, first=true;
const reset=()=>{yaw=pitch=0;factor=1;g3?.wake()};
$('#reset').onclick=reset;
$$('[data-zoom]').forEach(b=>b.onclick=()=>factor=clamp(factor*Number(b.dataset.zoom),.46,1.7));
steps.forEach((s,i)=>{const b=document.createElement('button');b.setAttribute('aria-label','Étape '+(i+1)+' · '+s.querySelector('h3').textContent);b.onclick=()=>step(i);$('.segments').append(b)});
function step(i){
 phase=clamp(i,0,5); reset();
 steps.forEach((s,n)=>{s.hidden=n!==phase});
 $$('.segments button').forEach((b,n)=>{b.classList.toggle('done',n<=phase);b.setAttribute('aria-pressed',n===phase)});
 $('#phase').textContent='Étape '+(phase+1)+' / 6';$('#back').disabled=phase===0;
 $('#forward').textContent=phase===5?'Passer à l’essai libre':'Étape suivante';
}
$('#forward').onclick=()=>phase===5?setMode('essai'):step(phase+1);$('#back').onclick=()=>step(phase-1);step(0);
function setMode(m){
 mode=m;free.s=0;free.f=0;freeTick(0);reset();first=true;
 modeButtons.forEach((b,i)=>{modules[i].hidden=b.dataset.mode!==m;b.setAttribute('aria-pressed',b.dataset.mode===m)});
 $('.tags').classList.remove('on');
 if(m!=='essai')g3?.dir('x+');
 if(g3)status3d();
}
modeButtons.forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
const route=hash=>{if(['#banc','#essai','#ecarteur'].includes(hash)){setMode(hash.slice(1));$('#banc').scrollIntoView()}};
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{if(['#banc','#essai','#ecarteur'].includes(a.hash)){e.preventDefault();if(location.hash!==a.hash){try{history.pushState(null,'',a.hash)}catch{location.hash=a.hash}}route(a.hash)}}));
addEventListener('hashchange',()=>route(location.hash));if(location.hash)route(location.hash);
stage.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.button||!g3)return;drag=[e.clientX,e.clientY,yaw,pitch];stage.setPointerCapture(e.pointerId)});
stage.addEventListener('pointermove',e=>{if(!drag)return;yaw=clamp(drag[2]-(e.clientX-drag[0])*.009,mode==='ecarteur'?-.95:-Math.PI,mode==='ecarteur'?.95:Math.PI);if(e.pointerType!=='touch')pitch=clamp(drag[3]+(e.clientY-drag[1])*.007,-.44,1)});
stage.addEventListener('lostpointercapture',()=>drag=null);
function status3d(){$('.labstatus').textContent='Glissez pour pivoter'}
function setup(){
 if(loading)return;loading=true;
 SHS3D.init($('#gl')).then(g=>{g3=g;status3d();g.wake()}).catch(fallback);
}
const fallbackEl=$('#fallback');let signature='';
function fallback(){
 g3=null;$('#gl').hidden=true;fallbackEl.hidden=false;$('.orbit').hidden=true;$('.tags').hidden=true;
 $('.labstatus').textContent='Schéma interactif · WebGL indisponible';
}
$('#gl').addEventListener('webglcontextlost',fallback);
function diagram(){
 const key=[mode,phase,rodIn.value,cut,free.xr,...Object.values(free.dev).map(Math.round)].join('.');
 if(signature===key)return;signature=key;
 const y=+rodIn.value*.38;
 if(mode==='banc'){
 const views=['0 0 760 460','0 0 760 460','245 155 350 220','340 120 400 260','220 110 480 300','0 0 760 460'];
 fallbackEl.innerHTML='<svg viewBox="'+views[phase]+'"><image width="460" height="760" transform="translate(760 0) rotate(90)" href="assets/img/brevet-banc-fig1.png"/></svg>';
 }else if(mode==='ecarteur'){
 fallbackEl.innerHTML=`<svg viewBox="0 0 640 300"><g fill="#282d33"><rect x="15" y="106" width="215" height="88" rx="16"/><rect x="237" y="${84-y}" width="300" height="23"/><rect x="237" y="${193+y}" width="300" height="23"/></g><g fill="#f3ae02"><path d="M237 ${106-y}h300v37l-150-35v35l-150-35Z"/><path d="M237 ${194+y}h300v-37l-150 35v-35l-150 35Z"/></g><path fill="#cb231e" transform="translate(${y*3.94} 0)" d="M85 109h152l150 35v-35l150 35v12l-150 35v-35l-150 35H85Z"/><rect x="15" y="106" width="522" height="88" rx="8" fill="#6c737b" opacity="${cut?0:1}"/></svg>`;
 }else{
 const {x,y,z}=free.dev;
 fallbackEl.innerHTML=`<svg viewBox="0 0 680 340"><g stroke="#9fa3aa" stroke-dasharray="6 6" fill="none"><path d="M55 90H590V230H55Z M590 30V300 M500 90H650"/></g><g stroke="#30343a" stroke-width="19" fill="none"><path d="M55 90H410L${590+x} ${90+z}M55 230H590 M90 90V230 M356 90V230 M${590+x} ${90+z}L590 230"/></g><g fill="#1e2022"><rect x="138" y="32" width="100" height="40" rx="10"/><rect x="138" y="250" width="100" height="40" rx="10"/><rect x="415" y="32" width="100" height="40" rx="10"/><rect x="415" y="250" width="100" height="40" rx="10"/></g><path d="M55 300H430L${590+x} ${300-y}" fill="none" stroke="#dc241c" stroke-width="9"/><circle cx="${590+x}" cy="${90+z}" r="16" fill="#dc241c"/><circle cx="590" cy="90" r="20" stroke="#308358" fill="none" stroke-width="4"/>${free.xr?'':'<rect x="25" y="20" width="600" height="265" rx="84" fill="#99a2ae" opacity=".34"/>'}</svg>`
 }
}
new IntersectionObserver(es=>{if(es[0].isIntersecting)setup()},{rootMargin:'380px'}).observe(stage);
new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(!visible)free.s=0}).observe($('.lab'));
let last=0;
function loop(time){
 requestAnimationFrame(loop);const dt=clamp((time-last)/1000,0,.08);last=time;if(!visible)return;
 if(mode==='essai'&&(free.s||free.f||!$('#ffill').style.transform))freeTick(dt);
 if(!g3){if(!fallbackEl.hidden)diagram();return}
 const tool=mode==='ecarteur',aspect=stage.clientWidth/stage.clientHeight;
 let state;
 if(tool)state={...TOOL,open:rodIn.value/100,cut};
 else if(mode==='banc'){
 state={...STEPS[phase]};
 if(phase===0)Object.assign(state,{px:5.7,py:4.7,pz:9.2,ty:1.04});
 }else{
 const d=free.dev,key=free.ax?free.ax+(free.s||free.ls||1):'x1';
 if(free.s)free.ls=free.s;
 g3.dir(DIR[key]);
 state={...FREE,...FB[key],px:5,py:4.5,tx:.32,dx:d.x*.0036,dy:d.y*.0036,dz:d.z*.0036,c:clamp(Math.hypot(d.x,d.y*1.4,d.z*1.3)/105),pull:free.f/MAX,slack:1-Math.min(1,free.f/1.6)*.98-.01,xray:free.xr?1:0};
 }
 state.sx=0;state.sy=-.026;
 const vx=state.px-state.tx,vz=state.pz-state.tz;
 state.px=state.tx+vx*Math.cos(yaw)+vz*Math.sin(yaw);
 state.pz=state.tz-vx*Math.sin(yaw)+vz*Math.cos(yaw);state.py+=pitch*6;
 const magnify=tool?1:mode==='banc'&&[2,4].includes(phase)?1.05:1.2;
 g3.mode(tool?'tool':'car');g3.set(zoom(state,factor*magnify*Math.max(1,1.45/aspect)));
 try{g3.step(dt,first||calm)}catch(e){fallback();return}first=false;
 $('.tags').classList.toggle('on',tool&&!!cut&&Math.abs(yaw)<.45&&factor>=.9&&Math.abs(pitch)<.25);
 if(tool&&cut&&stage.clientWidth>590){
 const pt=g3.toolPoints();$$('.tags span').forEach((el,i)=>{
 const l=stage.clientHeight*[.19,.15,.23,.13][i],up=i>1;
 el.classList.toggle('dn',!up);el.style.setProperty('--l',l+'px');
 el.style.transform='translate('+Math.round(pt[i][0]-el.offsetWidth/2)+'px,'+Math.round(pt[i][1]+(up?-l-el.offsetHeight:l))+'px)';
 });
 }
}
requestAnimationFrame(loop);
})();

