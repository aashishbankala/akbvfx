(()=>{
  // Exported editor settings used by both local and network previews.
  window.akbHeroDefaults={
    Slash:{x:4,y:0,weight:77,height:166},
    'CG Generalist':{x:5},
    Logo:{x:11},
    AKBVFX:{x:10,stroke:0},
    'Open to work':{y:4},
    reelRadiusV2:true
  };
  const links=[
    ['Email','mailto:aashishbankala@gmail.com'],
    ['Resume',root+'assets/docs/AashishKumarBankala_Resume_2026.pdf'],
    ['LinkedIn','https://www.linkedin.com/in/aashish-kumar-bankala-3ab669327/'],
    ['Instagram','https://www.instagram.com/akb_vfx/']
  ];
  const linkList=links.map(([label,url])=>`<a href="${url}" ${label==='Email'?'':'target="_blank" rel="noopener"'}>${label}<svg aria-hidden="true" viewBox="0 0 20 20"><path d="M4.5 15.5 15.5 4.5M5.5 4.5h10v10"/></svg></a>`).join('');
  document.querySelector('[name="theme-color"]').content='#090d0c';
  document.body.id='home';
  // Load type independently so a slow font request cannot hold up the layout.
  const font=document.createElement('link');
  font.rel='stylesheet';
  font.href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';
  document.head.append(font);
  const page=document.createElement('div');
  page.className='page-scroll';
  const topBar=document.querySelector('header');
  topBar.before(page);
  page.append(topBar,main);
  const scroller=document.scrollingElement;
  history.scrollRestoration='manual';
  const nameLink=document.createElement('a');
  nameLink.className='name-link';
  nameLink.href='#home';
  nameLink.textContent='Aashish Kumar';
  topBar.querySelector('.brand').replaceWith(nameLink);
  document.querySelector('.contact').outerHTML=`<div class="reach"><button type="button" class="contact" aria-expanded="false" aria-controls="reach-links">Get in touch <span aria-hidden="true">⌄</span></button><div id="reach-links" inert><div>${linkList}</div></div></div>`;
  const menu=document.querySelector('.reach');
  const trigger=menu.querySelector('button');
  const panel=menu.querySelector('#reach-links');
  function setMenu(open){
    if(open===menu.hasAttribute('open'))return;
    menu.toggleAttribute('open',open);
    trigger.setAttribute('aria-expanded',String(open));
    panel.inert=!open;
  }
  trigger.onclick=()=>setMenu(!menu.hasAttribute('open'));
  document.addEventListener('click',e=>{
    if(!menu.contains(e.target)||e.target.closest('a'))setMenu(false);
  });
  document.addEventListener('focusin',e=>{if(!menu.contains(e.target))setMenu(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&menu.hasAttribute('open')){setMenu(false);trigger.focus()}
  });
  const nav=document.querySelector('nav');
  nav.querySelector('[href="#art"]').remove();
  nav.insertAdjacentHTML('beforeend','<a href="#contact"><svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 6 9-6"/></svg>Contact</a>');
  const jobs=[
    ['Feb 2026 – Present','Office Assistant','SCADhome, Savannah','Manage front desk operations, coordinate check-ins and scheduling, and resolve student housing inquiries.'],
    ['Jun – Jul 2026','Pre-College Assistant','SCAD, Savannah','Led student activities, supervised transportation and coordinated schedules with families and staff.'],
    ['Mar 2025','Photographer','SCAD District Newspaper','Photographed a SCAD District humor feature that earned a 2026 CSPA Gold Circle Award.'],
    ['Aug 2022','Graphic Designer & Editor','Franklin Joseph Project Consultant','Designed branded event posters and edited presentations in collaboration with a creative team.']
  ];
  const filters=['All','Houdini','Maya','Unreal','Nuke','Artwork'];
  const software=window.AKBVFX_SOFTWARE||[];
  const listedProjects=projects.filter(p=>p.slug!=='showreel-2026');
  const matches=f=>listedProjects.filter(p=>f==='All'||p.software.includes(f==='Unreal'?'Unreal Engine':f));
  const projectLogos=p=>(p.software||[]).map(name=>software.find(item=>item.name===name)).filter(Boolean)
    .map(item=>`<span class="card-software-logo" title="${escapeText(item.name)}"><img src="${root+item.logo}" alt="${escapeText(item.name)} logo" loading="lazy"></span>`).join('');
  const label=p=>`<p class="category">${escapeText(p.kicker)}</p>`;
  function projectCards(list){
    return list.map(p=>`<a class="card" href="#work/${p.slug}">
      <div class="cover"><img src="${thumbs[p.cover]||'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='}" loading="lazy" alt="">${p.coverType==='video'&&!reduced.matches?`<video muted playsinline loop preload="none" aria-hidden="true" data-src="${root+p.cover}"></video>`:''}<span class="card-software-logos">${projectLogos(p)}</span><b aria-hidden="true"><svg viewBox="0 0 24 24"><g transform="rotate(-30 12 12)" stroke-linecap="round" stroke-linejoin="round"><path d="M9 13V6a1.5 1.5 0 0 1 3 0v5l1-1a1.5 1.5 0 0 1 2.5.5 1.5 1.5 0 0 1 2.5 1 1.5 1.5 0 0 1 2 1.5v3c0 3-2 5-5 5h-2c-2 0-3.5-1-5-3l-2.5-3.5a1.6 1.6 0 0 1 2.5-2z"/><path d="M10.5 1v1M6 3l1 1M4 7h2M15 3l-1 1"/></g></svg></b></div>
      ${label(p)}<h3>${escapeText(p.title)}</h3>
      <div class="tags"><span>${escapeText(p.date)}</span><span>${escapeText(p.software.join(' / '))}</span></div></a>`).join('');
  }
  const portrait={src:'assets/images/about-portrait.jpg',type:'image',title:'Aashish Kumar Bankala'};
  main.innerHTML=`${hero()}
    <section id="work">
      <h2>Selected <em>works</em></h2>
      <div class="switch" role="group" aria-label="Work category">
        ${filters.map(f=>`<button data-page="${f}" aria-pressed="false">${f} <sup>${f==='Artwork'?art.length:matches(f).length+(f==='All'?art.length:0)}</sup></button>`).join('')}
      </div>
      <div class="grid" id="projects"></div>
      <div id="artwork" hidden>${artGrid()}</div>
      <div id="breakdown" hidden></div>
    </section>
    <section id="about">
      <h2>About <em>me</em></h2>
      <div class="bio"><button class="bio-photo" type="button" data-open="0" aria-haspopup="dialog" aria-label="Enlarge portrait of Aashish Kumar Bankala"><img loading="lazy" src="${thumbs[portrait.src]}" alt="Aashish Kumar Bankala"></button>
      <div><h3>Aashish Kumar<br>Bankala</h3><span>VFX Artist &amp; CG Generalist</span>
      <p class="location">Based in Savannah, GA, USA <time aria-label="Savannah local time"></time></p></div></div>
      <p class="copy">Currently exploring Houdini’s procedural workflows and Nuke’s CG integration, I’m always looking to expand my skills, experiment with new techniques, and collaborate with creative people on exciting projects.</p>
      <p class="copy">Outside of VFX, I’m usually gaming, playing ping pong, badminton, or at the gym!</p>
      <h3>Project experience</h3>
      <div class="timeline">
        <details><summary><time>May 2026</time><strong>Actor &amp; Generalist</strong><small>Pokémon Fail · LED XR stage shoot</small></summary><p>Performed on camera and supported virtual production on an LED XR stage.</p></details>
        <details><summary><time>Apr 2026</time><strong>Project Manager</strong><small>One Last Time · Unreal Engine</small></summary><p>Managed production, operated the camera and shaped the story through editing for this Unreal Engine project.</p><a class="back" href="#work/unreal-one-last-time-cybercity">View project ↗</a></details>
      </div>
      <h3>Work experience</h3>
      <div class="timeline">${jobs.map(([date,role,company,info])=>`<details><summary><time>${date}</time><strong>${role}</strong><small>${company}</small></summary><p>${info}</p></details>`).join('')}</div>
      <h3>Education</h3>
      <p class="education">B.F.A. in Visual Effects<br>SCAD · Savannah, GA<br><span>Sep 2024 – Jun 2028 · Expected</span></p>
      <a class="pill resume-link" href="${links[1][1]}" target="_blank" rel="noopener">View full resume <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16 16 4M7 4h9v9"/></svg></a>
    </section>
    <section id="contact"><h2>Get in <em>touch</em></h2>
      <a class="address" href="${links[0][1]}">${links[0][1].slice(7)}</a>
      <div class="directory">
        <a href="${links[0][1]}">Email link</a>
        ${[2,3,1].map(i=>`<a href="${links[i][1]}" target="_blank" rel="noopener">${links[i][0]}</a>`).join('')}
      </div>
      <div class="contact-end">
        <a class="footer-brand" href="#home" aria-label="AKB VFX home"><svg class="footer-mark" viewBox="0 0 90 180" aria-hidden="true"><path d="M43 2v176M20 39v106M67 39v110M3 63l40 34 25-34 19 14-13 21 13 15-20 20-24-36L3 142"/></svg><strong>AKB<span>VFX</span></strong></a>
        <a class="back top-link" href="#home">Back to top <svg viewBox="0 0 16 20" aria-hidden="true"><path d="M8 7v10"/><path class="arrowhead" d="M3.5 8 8 2l4.5 6Z"/></svg></a>
      </div>
    </section>`;
  const closingRows=new WeakMap();
  main.addEventListener('click',e=>{
    const summary=e.target.closest('.timeline summary');
    if(!summary)return;
    const details=summary.parentElement;
    if(!details.open||reduced.matches||!details.animate)return;
    e.preventDefault();
    if(closingRows.has(details))return;
    const start=details.getBoundingClientRect().height;
    const style=getComputedStyle(details);
    const end=summary.getBoundingClientRect().height+
      parseFloat(style.borderTopWidth||0)+parseFloat(style.borderBottomWidth||0);
    details.classList.add('is-closing');
    details.style.overflow='hidden';
    const animation=details.animate(
      [{height:start+'px'},{height:end+'px'}],
      {duration:240,easing:'cubic-bezier(.2,.7,.25,1)',fill:'forwards'}
    );
    closingRows.set(details,animation);
    const content=[...details.children].filter(el=>el!==summary);
    for(const el of content)el.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});
    animation.onfinish=()=>{
      details.open=false;
      details.classList.remove('is-closing');
      animation.cancel();
      for(const el of content)for(const effect of el.getAnimations())effect.cancel();
      details.style.overflow='';
      closingRows.delete(details);
    };
  });
  const still=main.querySelector('.hero img');
  const background=document.createElement('video');
  background.muted=background.defaultMuted=background.loop=background.playsInline=background.autoplay=true;
  background.poster=still.src;
  background.setAttribute('aria-hidden','true');
  // The existing Swedish Bar poster matches the shot one second in.
  background.src=root+heroProject.cover+'#t=1';
  still.replaceWith(background);
  let onScreen=false;
  function syncBackground(){
    if(!onScreen||document.hidden||viewer.open||document.fullscreenElement)background.pause();
    else if(background.paused)background.play().catch(()=>{});
  }
  new IntersectionObserver(([entry])=>{
    onScreen=entry.isIntersecting;
    syncBackground();
  }).observe(background);
  new MutationObserver(syncBackground).observe(viewer,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',syncBackground);
  document.addEventListener('fullscreenchange',syncBackground);
  const heroName=main.querySelector('.hero h1');
  const roleLine=main.querySelector('.hero .eyebrow');
  heroName.before(Object.assign(document.createElement('a'),{
    className:'availability',href:'#contact',textContent:'Open to work'
  }));
  heroName.after(roleLine);
  roleLine.innerHTML='VFX Artist <i class="role-slash">/</i> CG Generalist';
  const byId=id=>document.getElementById(id);
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
  function tick(){
    document.querySelector('.location time').textContent=clock.format(new Date()).replace(/ (EST|EDT)$/, ' local time, $1');
    setTimeout(tick,60000-Date.now()%60000);
  }
  tick();
  const buttons=[...document.querySelectorAll('.switch button')];
  const sections=[...nav.querySelectorAll('a')];
  const breakdown=byId('breakdown');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const closeButton=viewer.querySelector('.close');
  const icon=path=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
  closeButton.innerHTML=icon('M6 6L18 18M18 6L6 18');
  pager.firstElementChild.innerHTML=icon('M15 5L8 12L15 19');
  pager.lastElementChild.innerHTML=icon('M9 5L16 12L9 19');
  // Use one gesture handler for touch, pen and mouse in the Mint viewer.
  viewer.ontouchstart=viewer.ontouchend=null;
  let drag,closing=false;
  function moveViewer(y,opacity){
    viewer.style.transform='translateY('+y+'px)';
    viewer.style.opacity=opacity;
  }
  function dismiss(){
    if(closing)return;
    drag=null;
    if(reduced.matches){viewer.close();return}
    closing=true;
    viewer.style.transition='transform .24s ease-in,opacity .22s ease-out';
    moveViewer(viewer.clientHeight,0);
    setTimeout(()=>{if(closing)viewer.close()},245);
  }
  closeButton.onclick=dismiss;
  viewer.oncancel=e=>{e.preventDefault();dismiss()};
  viewer.addEventListener('close',()=>{
    closing=false;
    drag=null;
    viewer.style.transition=viewer.style.transform=viewer.style.opacity='';
  });
  function resetDrag(){
    drag=null;
    viewer.style.transition=reduced.matches?'none':'transform .2s ease-out,opacity .2s ease-out';
    moveViewer(0,1);
  }
  viewer.onpointerdown=e=>{
    if(closing)return;
    if(!e.isPrimary){resetDrag();return}
    if(e.button!==0||e.target.closest('button')||window.visualViewport?.scale>1)return;
    if(e.target.tagName==='VIDEO'&&e.clientY>e.target.getBoundingClientRect().bottom-64)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp};
    viewer.style.transition='none';
    viewer.setPointerCapture(e.pointerId);
  };
  viewer.onpointermove=e=>{
    if(drag?.id!==e.pointerId||reduced.matches)return;
    const y=e.clientY-drag.y;
    if(y>Math.abs(e.clientX-drag.x))moveViewer(y,Math.max(.25,1-y/viewer.clientHeight));
    else moveViewer(0,1);
  };
  viewer.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    const flick=dy>42&&dy/(e.timeStamp-drag.time)>.55;
    if(dy>Math.abs(dx)*1.2&&(dy>Math.min(110,viewer.clientHeight*.16)||flick))return dismiss();
    resetDrag();
    if(media.length>1&&Math.abs(dx)>Math.max(48,Math.abs(dy)*1.3))show(index-Math.sign(dx));
  };
  viewer.onlostpointercapture=e=>{if(drag?.id===e.pointerId)resetDrag()};
  const strip=document.querySelector('.switch');
  const header=document.querySelector('header');
  const workSection=byId('work');
  function positionPill(animate=false){
    const active=strip.querySelector('[aria-pressed=true]');
    if(strip.hidden||!active)return;
    strip.classList.toggle('ready',animate&&!reduced.matches);
    const x=active.offsetLeft,width=active.offsetWidth;
    strip.style.setProperty('--pill-x',x+'px');
    strip.style.setProperty('--pill-width',width+'px');
    strip.scrollTo({left:x+(width-strip.clientWidth)/2,behavior:animate&&!reduced.matches?'smooth':'instant'});
  }
  const sizes=new ResizeObserver(()=>positionPill());
  sizes.observe(strip);
  buttons.forEach(b=>sizes.observe(b));
  const visible=new Set();
  let gallery=[];
  // Prepare nearby videos before they enter the viewport. Playback remains
  // limited to the visibility observer below.
  const warmup=new IntersectionObserver(entries=>{
    for(const {target:video,isIntersecting} of entries){
      if(!isIntersecting||!video.isConnected)continue;
      if(!navigator.connection?.saveData&&!video.hasAttribute('src')){
        video.preload='auto';
        video.src=video.dataset.src;
      }
      warmup.unobserve(video);
    }
  },{rootMargin:'1100px 0px'});
  function syncVideos(){
    for(const video of visible){
      if(document.hidden||viewer.open||(document.fullscreenElement&&document.fullscreenElement!==video))video.pause();
      else if(video.paused&&!video.controls&&!video.webkitDisplayingFullscreen){
        video.play().catch(()=>{});
      }
    }
  }
  const observer=new IntersectionObserver(entries=>{
    for(const {target:video,isIntersecting} of entries){
      if(!video.isConnected)continue;
      if(isIntersecting){
        if(!video.hasAttribute('src'))video.src=video.dataset.src;
        visible.add(video);
      }else{
        visible.delete(video);
        if(document.fullscreenElement!==video&&!video.webkitDisplayingFullscreen)video.pause();
      }
    }
    syncVideos();
  },{rootMargin:'-68px 0px -65px 0px'});
  document.addEventListener('visibilitychange',syncVideos);
  viewer.addEventListener('close',syncVideos);
  document.addEventListener('fullscreenchange',syncVideos);
  function trackVideo(video){
    video.muted=video.defaultMuted=video.playsInline=video.loop=true;
    video.addEventListener('playing',()=>video.classList.add('playing'),{once:true});
    video.addEventListener('canplay',()=>{if(visible.has(video))syncVideos()});
    observer.observe(video);
    warmup.observe(video);
  }
  const grid=byId('projects');
  grid.innerHTML=projectCards(listedProjects);
  grid.querySelectorAll('video').forEach(trackVideo);
  function switchWork(hash,animate=false){
    for(const video of breakdown.querySelectorAll('video')){
      observer.unobserve(video);
      warmup.unobserve(video);
      visible.delete(video);
      video.pause();
    }
    const p=projects.find(x=>hash==='#work/'+x.slug);
    const category=hash==='#art'?'Artwork':filters.find(f=>hash==='#work-'+f.toLowerCase())||'All';
    grid.hidden=!!p||category==='Artwork';
    if(!grid.hidden){
      const selected=new Set(matches(category));
      listedProjects.forEach((item,i)=>{grid.children[i].hidden=!selected.has(item)});
    }
    byId('artwork').hidden=category!=='Artwork';
    strip.hidden=!!p;
    document.querySelector('#work>h2').hidden=!!p;
    breakdown.hidden=!p;
    breakdown.innerHTML=p?detail(p):'';
    gallery=p?media:[];
    if(p)mountPlayer(p);
    breakdown.querySelectorAll('.cover video').forEach(trackVideo);
    if(!p){
      for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.page===category);
      positionPill(animate);
    }
  }
  function mountPlayer(p){
    const next=listedProjects[(listedProjects.indexOf(p)+1)%listedProjects.length]||listedProjects[0];
    breakdown.querySelector('.eyebrow').outerHTML='<h2 class="next-title">Next project<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h18m-7-7 7 7-7 7"/></svg></h2>';
    breakdown.querySelector('.card').outerHTML=projectCards([next]);
    breakdown.querySelector('h1').insertAdjacentHTML('beforebegin',label(p));
    for(const tile of breakdown.querySelectorAll('button.tile')){
      const item=gallery[Number(tile.dataset.open)];
      if(item.type!=='video')continue;
      const video=document.createElement('video');
      video.muted=video.defaultMuted=video.playsInline=video.loop=true;
      video.preload='none';
      video.dataset.src=root+item.src;
      if(thumbs[item.src])video.poster=thumbs[item.src];
      tile.replaceChildren(video);
      tile.setAttribute('aria-label','Open fullscreen: '+(item.title||item.caption||item.alt||p.title));
      trackVideo(video);
      tile.onclick=async e=>{
        e.stopPropagation();
        if(video.controls)return;
        video.controls=true;
        const restore=()=>{
          if(document.fullscreenElement===video)return;
          document.removeEventListener('fullscreenchange',restore);
          video.removeEventListener('webkitendfullscreen',restore);
          video.controls=false;
          video.muted=true;
          // iOS can pause the video after its fullscreen exit event.
          const resume=()=>{
            if(!video.isConnected||video.controls)return;
            const rect=video.getBoundingClientRect();
            if(rect.height&&rect.bottom>68&&rect.top<innerHeight-65)visible.add(video);
            syncVideos();
          };
          requestAnimationFrame(resume);
          setTimeout(resume,300);
        };
        document.addEventListener('fullscreenchange',restore);
        video.addEventListener('webkitendfullscreen',restore);
        if(!video.hasAttribute('src'))video.src=video.dataset.src;
        video.play().catch(()=>{});
        try{
          if(video.requestFullscreen)await video.requestFullscreen();
          else video.webkitEnterFullscreen();
        }catch{
          show(Number(tile.dataset.open));
          restore();
        }
      };
    }
  }
  function go(hash,initial=false){
    if(viewer.open)viewer.close();
    const work=/^#(work|art)(\/|-|$)/.test(hash);
    if(work||initial||hash==='#home')switchWork(hash);

    const target=work?byId('work'):byId(hash.slice(1))||byId('home');
    const behavior=initial||reduced.matches?'instant':'smooth';
    if(target===document.body)scroller.scrollTo({top:0,behavior});
    else target.scrollIntoView({behavior});
    highlight();
  }
  function navigate(hash){
    if(/^#work\//.test(hash) && /^#work\//.test(location.hash)){
      history.replaceState(history.state,'',hash);
      go(hash);
      return;
    }
    if(/^#work\//.test(hash) && !/^#work\//.test(location.hash)){
      history.replaceState({...history.state,returnY:window.scrollY},'',location.href);
      history.pushState({projectEntry:true},'',hash);
      go(hash);
      if(parent!==window)parent.postMessage({page:hash},'*');
      return;
    }
    if(/^#work\//.test(location.hash) && hash==='#work' && history.state?.projectEntry){
      history.back();
      return;
    }
    if(location.hash!==hash)history.pushState(null,'',hash);
    go(hash);
    if(parent!==window&&hash!=='#contact')parent.postMessage({page:hash},'*');
  }
  function highlight(){
    const top=workSection.getBoundingClientRect().top;
    // Reveal before the scroll settles, allowing for mobile viewport shifts.
    const reveal=top<=header.offsetHeight+48;
    const atHome=scroller.scrollTop<header.offsetHeight;
    header.classList.toggle('at-home',atHome);
    header.classList.toggle('revealed',reveal||atHome);
    if(!reveal&&!atHome)setMenu(false);
    const bottom=scroller.scrollTop+scroller.clientHeight>=scroller.scrollHeight-2;
    const active=bottom?sections.at(-1):sections.filter(a=>byId(a.hash.slice(1)).getBoundingClientRect().top<innerHeight*.32).at(-1)||sections[0];
    for(const a of sections){
      if(a===active)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  document.addEventListener('click',e=>{
    const control=e.target.closest('nav a,.switch button,summary,.pill,.back,.directory>*');
    if(control?.matches('.timeline summary')&&!reduced.matches){
      control.animate(
        [{transform:'scale(1)'},{transform:'scale(1.0175)'},{transform:'scale(1)'}],
        {duration:270,easing:'ease-out',transformOrigin:'left center'}
      );
    }else if(control&&!reduced.matches){
      const icon=control.querySelector('svg')||control;
      icon.animate(['none','translateY(-2px) scale(1.035)','none'].map(transform=>({transform})),
        {duration:270,easing:'ease-out'});
    }
    const a=e.target.closest('a[href^="#"]');
    if(!a||e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    navigate(a.hash);
  });
  for(const b of buttons)b.onclick=()=>{
    const workTop=workSection.getBoundingClientRect().top;
    const fromHome=workTop>header.offsetHeight+17;
    if(!fromHome&&b.getAttribute('aria-pressed')==='true')return;
    const hash=b.dataset.page==='Artwork'?'#art':b.dataset.page==='All'?'#work':'#work-'+b.dataset.page.toLowerCase();
    if(location.hash!==hash)history.pushState(null,'',hash);
    switchWork(hash,true);
    const results=byId(b.dataset.page==='Artwork'?'artwork':'projects');
    if(!reduced.matches){
      results.animate({opacity:[.28,1]},{duration:260,easing:'ease-out'});
    }
    if(fromHome){
      workSection.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    }else if(workTop<=0){
      const inset=header.offsetHeight+8+strip.offsetHeight+20;
      scroller.scrollBy({top:results.getBoundingClientRect().top-inset,behavior:'instant'});
    }
    highlight();
    if(parent!==window)parent.postMessage({page:hash},'*');
  };
  main.addEventListener('click',e=>{
    const opener=e.target.closest('[data-open]');
    if(opener&&!opener.querySelector('video'))visible.forEach(v=>v.pause());
    if(e.target.closest('.bio-photo'))media=[portrait];
    else media=e.target.closest('.hero')?[reel]:e.target.closest('.art')?art:gallery;
  },true);
  window.addEventListener('scroll',highlight,{passive:true});
  addEventListener('popstate',()=>{
    if(Number.isFinite(history.state?.returnY) && !/^#work\//.test(location.hash)){
      switchWork(location.hash||'#home');
      window.scrollTo({top:history.state.returnY,behavior:'instant'});
      highlight();
    }else go(location.hash);
  });
  // Let iOS handle its own history swipe when available. Provide a left-edge
  // inward swipe for browsers that do not perform native back navigation.
  let edge=null;
  document.addEventListener('touchstart',e=>{
    const t=e.touches[0];
    edge=/^#work\//.test(location.hash)&&!viewer.open&&(t.clientX<24||t.clientX>innerWidth-24)
      ?{x:t.clientX,y:t.clientY}:null;
  },{passive:true});
  document.addEventListener('touchend',e=>{
    if(!edge)return;
    const t=e.changedTouches[0],edgeStartX=edge.x,dx=t.clientX-edge.x,dy=t.clientY-edge.y;
    edge=null;
    const inward=(edgeStartX<24&&dx>70)||(edgeStartX>innerWidth-24&&dx< -70);
    if(inward&&Math.abs(dy)<Math.abs(dx)*.6&&/^#work\//.test(location.hash)){
      if(history.state?.projectEntry)history.back();
      else navigate('#work');
    }
  },{passive:true});
  document.addEventListener('touchcancel',()=>{edge=null},{passive:true});
  addEventListener('message',e=>{
    if(e.source===parent&&/^#(home|work(\/[a-z0-9-]+)?|art|about)$/.test(e.data?.section)){
      history.replaceState(null,'',e.data.section);
      go(e.data.section);
    }
  });
  go(location.hash||'#home',true);
  if(location.protocol==='file:'||['localhost','127.0.0.1'].includes(location.hostname)){
    const tools=document.createElement('script');
    tools.src='hero-layout.js?v=7';
    tools.onerror=applyHeroDefaults;
    document.head.append(tools);
  }else applyHeroDefaults();
  function applyHeroDefaults(){
    // The network preview cannot access the editor's browser storage.
    // Apply the exported defaults directly, without enabling editing controls.
    const d=window.akbHeroDefaults;
    const role=main.querySelector('.hero .eyebrow');
    const generalist=document.createElement('span');
    generalist.style.cssText='display:inline-block;color:inherit';
    role.lastChild.before(generalist);
    generalist.append(role.lastChild);
    generalist.className='generalist-label';
    const style=document.createElement('style');
    style.textContent=`
      .hero .role-slash{transform-origin:left center;transform:translate(${d.Slash.x}px,${d.Slash.y}px) scaleY(${d.Slash.height/100}) skewX(-4deg)!important;-webkit-text-stroke:${d.Slash.weight/100}px currentColor}
      .hero .generalist-label{transform:translateX(${d['CG Generalist'].x}px)}
      .hero .availability{transform:translateY(${d['Open to work'].y}px)!important}
      .footer-mark{transform:translateX(${d.Logo.x}px)}
      .footer-brand strong{transform:translateX(${d.AKBVFX.x}px);-webkit-text-stroke:${d.AKBVFX.stroke}px currentColor}
    `;
    document.head.append(style);
  }
})();
