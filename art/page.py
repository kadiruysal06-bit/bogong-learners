import json,html,sys,os,glob
from sets import S,prompt
D=[dict(id=s['id'],n=s['id'][:2],tr=s['tr'],c=len(s['items']),p=prompt(s,i==0)) for i,s in enumerate(S)]
LIB=os.path.join(os.path.dirname(os.path.abspath(__file__)),'library')
for d in D: d['h']=bool(glob.glob(os.path.join(LIB,d['id'],'*.webp')))   # already received
D.sort(key=lambda d:d['h'])
T='''<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><title>Little Learners resim promptları</title>
<meta name="claude:search" content="A phone checklist of image prompts for a children's learning game. Each row has a copy button, the full prompt and a tick for finished groups. Bright yellow, sky blue and coral look.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;700;800&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light;--ink:#1d2b4f;--sky:#bfe8ff;--sun:#ffd23f;--coral:#ef5b4c;--leaf:#23a45b}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--sky);color:var(--ink);font:17px/1.5 "Baloo 2",system-ui,sans-serif;overflow-x:clip}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
button{font:700 17px/1.2 "Baloo 2",system-ui,sans-serif;color:var(--ink);border:0;border-radius:14px;min-height:48px;padding:10px 16px;cursor:pointer}
button:focus-visible,summary:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.w{max-width:760px;margin:auto;padding:0 16px}
header{background:var(--sun);padding:20px 0 18px}
h1{font-size:34px;line-height:1.05;margin:0 0 8px;font-weight:800}
header p{margin:0 0 12px}
.bar{height:16px;border-radius:9px;background:#fff;overflow:hidden}.bar i{display:block;height:100%;width:0;background:var(--leaf);transition:width .3s}
ol.how{margin:18px 0;padding-left:24px}ol.how li{margin:4px 0}
.g{background:#fff;border-radius:18px;padding:14px;margin:0 0 12px}
.g.next{background:#fff3c4;box-shadow:0 0 0 4px var(--coral)}
.g.ok{background:#d9f5e3}
.t{display:flex;gap:12px;align-items:center;margin-bottom:10px}
.n{flex:none;width:44px;height:44px;border-radius:50%;background:var(--ink);color:#fff;font-weight:800;font-size:20px;display:grid;place-items:center}
.ok .n{background:var(--leaf)}
h2{font-size:20px;line-height:1.15;margin:0}.t small{font-size:15px}
.b{display:grid;grid-template-columns:1.5fr 1fr;gap:10px}
.copy{background:var(--coral);color:#fff}.copy.did{background:var(--leaf)}.tick{background:#e6eef7}.ok .tick{background:var(--leaf);color:#fff}
summary{padding:12px 0 2px;cursor:pointer;font-weight:700;min-height:44px}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font:15px/1.45 system-ui,sans-serif;background:#f2f7fc;border-radius:12px;padding:12px;margin:6px 0 0;user-select:text;-webkit-user-select:text}
footer{padding:8px 0 40px}
</style></head><body>
<header><div class="w"><h1>Little Learners resimleri</h1><p id="say"></p><div class="bar"><i id="fill"></i></div></div></header>
<main class="w">
<ol class="how"><li>GPT sohbetine önce <b>Karakter Referansı</b> resmini ekle (Claude sana gönderdi). Kız, Pip, köpek ve anne hep aynı kalsın.</li><li>Yeni kitapların hepsini <b>aynı sohbette</b> yaptır. Baba ve kırmızı böcek birden çok kitapta geçiyor.</li><li>Resmi indirip Claude'a at, numarasını yaz: "28 numara". Hepsini toplu da atabilirsin.</li></ol>
<div id="list"></div></main>
<footer class="w">İşaretler yalnızca bu telefonda saklanır.</footer>
<script>{
const D=__D__,K='ll_art_done',$=i=>document.getElementById(i);let done={};try{done=JSON.parse(localStorage.getItem(K))||{}}catch(e){}D.forEach(g=>{if(g.h)done[g.id]=true});
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
$('list').innerHTML=D.map((g,i)=>`<section class="g" id="g${g.n}"><div class="t"><span class="n">${+g.n}</span><div><h2>${esc(g.tr)}</h2><small>${g.c} resim</small></div></div><div class="b"><button class="copy" data-i="${i}">Promptu kopyala</button><button class="tick" data-i="${i}"></button></div><details><summary>Promptu gör</summary><pre id="p${i}">${esc(g.p)}</pre></details></section>`).join('');
function draw(){const n=D.filter(g=>done[g.id]).length,nx=D.findIndex(g=>!done[g.id]);$('say').textContent=n===D.length?'Hepsi tamam!':`${D.length} grubun ${n} tanesi tamam. Sıradaki: ${+D[nx].n}, ${D[nx].tr}.`;$('fill').style.width=n/D.length*100+'%';
D.forEach((g,i)=>{const e=$('g'+g.n);e.classList.toggle('ok',!!done[g.id]);e.classList.toggle('next',i===nx);const t=e.querySelector('.tick');t.textContent=done[g.id]?'✔ Tamam':'Bitti mi?';t.setAttribute('aria-pressed',!!done[g.id])})}
async function copy(i){try{await navigator.clipboard.writeText(D[i].p);return true}catch(e){}const a=document.createElement('textarea');a.value=D[i].p;a.style.cssText='position:fixed;top:0;opacity:0';document.body.append(a);a.select();a.setSelectionRange(0,1e5);let ok=false;try{ok=document.execCommand('copy')}catch(e){}a.remove();return ok}
$('list').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,g=D[i];
if(b.classList.contains('tick')){done[g.id]=!done[g.id];try{localStorage.setItem(K,JSON.stringify(done))}catch(x){}draw();return}
if(await copy(i)){b.textContent='Kopyalandı ✔';b.classList.add('did')}else{b.textContent='Aşağıdan seçip kopyala';$('p'+i).closest('details').open=true}
setTimeout(()=>{b.textContent='Promptu kopyala';b.classList.remove('did')},2500)});
draw()}</script></body></html>'''
open(sys.argv[1],'w',encoding='utf8').write(T.replace('__D__',json.dumps(D,ensure_ascii=False).replace('<','\\u003c')))
