const {projects,art,thumbs}=portfolio;
const root='../';
const main=document.querySelector('main');
const viewer=document.querySelector('dialog');
const frame=viewer.querySelector('.frame');
const pager=viewer.querySelector('.pager');
const escapeText=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const heroProject=projects.find(project=>project.slug==='maya-swedish-bar')||projects[0];
const reel={src:'assets/media/showreel.mp4',type:'video',title:'Demo Reel 2026'};
const groups=['FX','FX','Look dev','Worlds','Worlds','Worlds','Worlds','Look dev'];
const cards=list=>list.map(p=>`<a class="card" href="#work/${p.slug}">
  <div class="cover"><img loading="lazy" decoding="async" src="${thumbs[p.cover]}" alt=""><b aria-hidden="true">↗</b></div>
  <h3>${escapeText(p.title)}</h3><p class="meta">${escapeText(p.software.join(' · '))} &nbsp; / &nbsp; ${escapeText(p.date)}</p></a>`).join('');
const hero=()=>`<div class="hero">
  <img fetchpriority="high" src="${thumbs[heroProject.cover]}" alt="Swedish Bar Environment">
  <p class="eyebrow">VFX Artist &amp; CG Generalist</p>
  <h1>Aashish Kumar<br><em>Bankala</em></h1>
  <button class="pill" data-open="0"><i class="play"></i>Watch demo reel <small>0:38</small></button>
</div>`;
const home=()=>`${hero()}
<div class="row"><h2>Selected <em>work</em></h2><a href="#work">All projects ↗</a></div>
<div class="grid">${cards([projects[0],projects[1],projects[3],projects[4]])}</div>
<section><a class="pill" href="#work">Explore all projects →</a></section>`;
let filter='All';
const filtered=()=>projects.filter((p,i)=>filter==='All'||groups[i]===filter);
const work=()=>`<article><h1>Project <em>Breakdowns</em></h1>
<div class="filters">${['All',...new Set(groups)].map(f=>`<button aria-pressed="${filter===f}" data-filter="${f}">${f}</button>`).join('')}</div>
<div class="grid">${cards(filtered())}</div></article>`;
const artGrid=()=>`<div class="art">${art.map((a,i)=>`<button data-open="${i}"><img loading="lazy" src="${thumbs[a.src]}" style="aspect-ratio:${a.ratio}" alt="${escapeText(a.title)}"></button>`).join('')}</div>`;
const artwork=()=>`<article><h1>Beyond <em>VFX</em></h1>${artGrid()}</article>`;
const about=()=>`<article><h1>Aashish Kumar <em>Bankala</em></h1>
<img class="portrait" src="${thumbs['assets/images/about-portrait.jpg']}" alt="Aashish Kumar Bankala">
<p class="copy">Hey! I'm Aashish Kumar, a Visual Effects artist.

I work with Houdini and Unreal Engine. Right now I’m especially interested in procedural FX, from building forms in SOPs and VEX to lighting scenes in Solaris.

Outside of VFX, I play competitive table tennis and badminton. I’m always up for a new collaboration.</p>
<div class="links"><a href="mailto:aashishbankala@gmail.com">Email ↗</a><a href="https://www.linkedin.com/in/aashish-kumar-bankala-3ab669327/">LinkedIn ↗</a><a href="https://www.instagram.com/akb_vfx/">Instagram ↗</a><a href="${root}assets/docs/AashishKumarBankala_Resume_2026.pdf">Resume ↗</a></div>
<section><h2>Tools of the <em>trade</em></h2><p class="copy">Houdini · Maya · Unreal Engine · Cinema 4D · Nuke · Blender · Substance Painter · Premiere Pro · Photoshop</p></section></article>`;
let media=[];
function tile(x,i){
  if(x.type==='pdf')return `<a class="pill" href="${root+x.src}">View breakdown PDF ↗</a>`;
  const video=x.type==='video';
  return `<figure><button class="tile" data-open="${i}" aria-label="${video?'Play':'View'} ${escapeText(x.title||x.alt||'breakdown '+i)}"><img loading="${i?'lazy':'eager'}" src="${thumbs[x.src]}" alt="">${video?'<b><i class="play"></i></b>':''}</button>${x.caption?'<figcaption>'+escapeText(x.caption)+'</figcaption>':''}</figure>`;
}
function detail(p){
  const cover={src:p.cover,type:p.coverType,title:p.title};
  const gallery=p.gallery.filter(x=>x.src!==p.cover);
  media=[cover,...gallery.filter(x=>x.type!=='pdf')];
  const next=projects[(projects.indexOf(p)+1)%projects.length];
  const fields=[[p.copy?.dateLabel||'Year',p.date],[p.copy?.softwareLabel||'Software',p.software.join(', ')],[p.copy?.roleLabel||'Responsibility',p.role],[p.copy?.rendererLabel||'Renderer',p.renderer]];
  return `<article><a href="#work" class="back">← All projects</a><h1>${escapeText(p.title)}</h1>
  ${tile(cover,0)}<p class="copy">${escapeText(p.description)}</p>
  <dl>${fields.filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${escapeText(v)}</dd></div>`).join('')}</dl>
  ${gallery.length?`<section><div class="row"><h2>Technical Process <em>&amp; BTS</em></h2></div><div class="grid">${gallery.map(x=>tile(x,media.indexOf(x))).join('')}</div></section>`:''}
  <section><p class="eyebrow">Next project</p>${cards([next])}</section></article>`;
}
let index=0;
function release(){
  const v=frame.querySelector('video');
  if(v){v.pause();v.removeAttribute('src');v.load()}
  frame.replaceChildren();
}
function show(i){
  release();
  index=(i+media.length)%media.length;
  const item=media[index], video=item.type==='video';
  const el=document.createElement(video?'video':'img');
  const title=item.title||item.caption||item.alt||'';
  if(video){el.controls=true;el.playsInline=true;el.setAttribute('aria-label',title||'Project video')}
  else el.alt=title;
  el.src=root+item.src;
  frame.append(el);
  pager.hidden=media.length===1;
  pager.querySelector('span').textContent=[title,(index+1)+' / '+media.length].filter(Boolean).join(' · ');
  if(!viewer.open)viewer.showModal();
  if(video)el.play().catch(()=>{});
}
viewer.querySelector('.close').onclick=()=>viewer.close();
viewer.onclose=release;
pager.firstElementChild.onclick=()=>show(index-1);
pager.lastElementChild.onclick=()=>show(index+1);
let start;
viewer.ontouchstart=e=>{
  start=e.touches.length===1?e.touches[0]:null;
  if(e.target.tagName==='VIDEO'&&start?.clientY>e.target.getBoundingClientRect().bottom-64)start=null;
};
viewer.ontouchend=e=>{
  if(!start||media.length<2)return;
  const end=e.changedTouches[0],dx=end.clientX-start.clientX;
  if(Math.abs(dx)>Math.max(55,Math.abs(end.clientY-start.clientY)*1.6))show(index-Math.sign(dx));
  start=null;
};
main.onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  if(btn.hasAttribute('data-open'))show(Number(btn.dataset.open));
  if(btn.dataset.filter){
    filter=btn.dataset.filter;
    main.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b===btn));
    main.querySelector('.grid').innerHTML=cards(filtered());
  }
};
const positions=new Map();
let current;
history.scrollRestoration='manual';
function render(){
  if(viewer.open)viewer.close();
  if(current)positions.set(current,scrollY);
  current=location.hash||'#home';
  const [key,slug]=current.slice(1).split('/');
  const page=['work','art','about'].includes(key)?key:'home';
  const p=page==='work'&&projects.find(x=>x.slug===slug);
  media=page==='art'?art:[reel];
  main.innerHTML=p?detail(p):({home,work,art:artwork,about})[page]();
  document.title=(p?.title||main.querySelector('h1').innerText.replaceAll('\n',' '))+' | AKB VFX';
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash==='#'+page)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  scrollTo(0,positions.get(current)||0);
}
if(new URLSearchParams(location.search).get('compare')==='mint'){
  const script=document.createElement('script');
  script.src='mint.js?v=66';
  document.head.append(script);
}else{
  window.addEventListener('hashchange',render);
  render();
}
