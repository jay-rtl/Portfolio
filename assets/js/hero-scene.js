(() => {
  const scene=document.querySelector('[data-art-directed-hero]');
  if(!scene)return;
  const hero=scene.closest('.cinematic-hero');
  const {href}=window.PORTFOLIO_UI;
  const gsap=window.gsap;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(min-width:851px) and (hover:hover) and (pointer:fine)');
  const compact=matchMedia('(max-width:760px)');
  const projects=['quality-general-services','tastar','davis-pest-solutions'].map(slug=>window.PORTFOLIO_DATA.projects.find(p=>p.slug===slug));
  const desktop=scene.querySelector('[data-hero-project-image]');
  const source=scene.querySelector('[data-hero-project-thumb]');
  const phone=scene.querySelector('[data-hero-phone-image]');
  const rigs=[scene.querySelector('.desktop-rig'),scene.querySelector('.phone-rig')];
  const selectors=[...scene.querySelectorAll('[data-hero-select]')];
  const status=scene.querySelector('[data-hero-project-status]');
  let index=0,displayed=0,revision=0,transition,entrance,visible=true,changing=false;

  const enter=()=>{
    entrance?.progress(1);entrance?.kill();
    hero.dataset.sceneReady='false';
    if(!gsap||reduced.matches||!fine.matches){hero.dataset.sceneReady='true';return;}
    entrance=gsap.timeline({defaults:{ease:'power3.out'},onComplete:()=>{hero.dataset.sceneReady='true';}});
    if(fine.matches) {
      entrance.fromTo(hero.querySelectorAll('.hero-name-line>span'),{yPercent:108},{yPercent:0,duration:.95,stagger:.11,clearProps:'transform'},0);
      entrance.fromTo(hero.querySelectorAll('.hero-intro,.hero-role,.hero-statement,.hero-actions,.hero-location'),{y:12,opacity:.65},{y:0,opacity:1,duration:.8,stagger:.05,clearProps:'transform,opacity'},.15);
      entrance.fromTo(rigs[0],{y:12},{y:0,duration:.85,clearProps:'transform'},.08);
      entrance.fromTo(rigs[1],{y:16},{y:0,duration:.9,clearProps:'transform'},.14);
      entrance.fromTo(scene.querySelector('.scene-project-details'),{y:12,opacity:.6},{y:0,opacity:1,duration:.75,clearProps:'transform,opacity'},.3);
    }
  };
  enter();

  const details=i=>{
    const p=projects[i];
    scene.dataset.livePreview=p.slug;
    const visit=scene.querySelector('.live-preview-note a');
    if(visit)visit.href=p.url;
    scene.querySelector('[data-hero-project-title]').textContent=p.title;
    scene.querySelector('[data-hero-project-category]').textContent=p.projectType||p.category;
    scene.querySelector('[data-hero-project-location]').textContent=p.location||(p.slug==='tastar'?'Australia':'New Zealand');
    scene.querySelector('[data-hero-project-number]').textContent=String(i+1).padStart(2,'0');
    scene.querySelectorAll('[data-hero-project-link]').forEach(link=>{link.href=href('/work/'+p.slug+'/');});
    scene.querySelector('[data-hero-screen-link]').setAttribute('aria-label','Explore '+p.title+' project');
    selectors.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===i)));
  };
  const loadImage=url=>new Promise((resolve,reject)=>{
    const img=new Image();img.decoding='async';img.onload=()=>img.decode().then(resolve,resolve);img.onerror=reject;img.src=url;
  });
  const resetRigs=()=>{if(gsap)gsap.set(rigs,{clearProps:'transform,opacity'});};
  const select=async next=>{
    document.dispatchEvent(new CustomEvent('preview-project-change'));
    index=(next+projects.length)%projects.length;
    const token=++revision,p=projects[index];
    entrance?.progress(1);entrance?.kill();entrance=null;
    transition?.kill();resetRigs();
    details(index);changing=true;scene.setAttribute('aria-busy','true');
    const laptop=p.laptopPreview||p;
    const full=href('/'+laptop.image),small=href('/'+laptop.image.replace('.webp','-small.webp'));
    const mobile=href('/img/'+p.slug+'-hero-mobile.webp');
    if(gsap&&!reduced.matches&&visible) {
      transition=gsap.timeline().to(rigs[0],{y:-12,rotation:-1,opacity:.35,duration:.22,ease:'power2.in'},0)
        .to(rigs[1],{y:14,rotation:2,opacity:.35,duration:.22,ease:'power2.in'},0);
    }
    try {
      // Only the selected project loads; an old request can never replace a newer selection.
      await Promise.all([loadImage(compact.matches?small:full),loadImage(mobile)]);
      if(token!==revision)return;
      transition?.kill();
      desktop.width=laptop.imageWidth||1200;desktop.height=laptop.imageHeight||650;
      source.srcset=small;desktop.src=full;desktop.alt=p.imageAlt||p.title+' public homepage';phone.src=mobile;
      displayed=index;
      if(gsap&&!reduced.matches&&visible) {
        transition=gsap.timeline({onComplete:()=>{resetRigs();changing=false;}})
          .fromTo(rigs[0],{y:20,rotation:1,opacity:.6},{y:0,rotation:0,opacity:1,duration:.58,ease:'power3.out'},0)
          .fromTo(rigs[1],{y:26,rotation:-2,opacity:.6},{y:0,rotation:0,opacity:1,duration:.62,ease:'power3.out'},.035);
      } else {resetRigs();changing=false;}
      scene.setAttribute('aria-busy','false');
      status.textContent='Project '+(index+1)+' of '+projects.length+': '+p.title;
      scene.dispatchEvent(new CustomEvent('preview-project-ready',{bubbles:true}));
    } catch {
      if(token!==revision)return;
      transition?.kill();resetRigs();index=displayed;details(index);changing=false;scene.setAttribute('aria-busy','false');
      status.textContent='The project preview could not load. Please try again.';
      scene.dispatchEvent(new CustomEvent('preview-project-ready',{bubbles:true}));
    }
  };
  scene.querySelector('[data-hero-prev]').addEventListener('click',()=>select(index-1));
  scene.querySelector('[data-hero-next]').addEventListener('click',()=>select(index+1));
  selectors.forEach((button,i)=>button.addEventListener('click',()=>select(i)));
  scene.addEventListener('keydown',event=>{
    if(event.target.closest('[data-preview-controls]'))return;
    if(!['ArrowRight','ArrowLeft'].includes(event.key))return;
    event.preventDefault();select(index+(event.key==='ArrowRight'?1:-1));
  });
  let touch;
  scene.addEventListener('touchstart',event=>{touch=event.touches.length===1&&!event.target.closest('[data-preview-controls]')?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null;},{passive:true});
  scene.addEventListener('touchend',event=>{
    if(!touch||!event.changedTouches.length)return;
    const dx=event.changedTouches[0].clientX-touch.x,dy=event.changedTouches[0].clientY-touch.y;touch=null;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)select(index+(dx<0?1:-1));
  },{passive:true});
  scene.addEventListener('touchcancel',()=>{touch=null;});

  // Independent wrappers keep parallax from competing with project transitions.
  const floats=[scene.querySelector('[data-parallax="desktop"]'),scene.querySelector('[data-parallax="phone"]')];
  const setters=gsap?floats.map(el=>({x:gsap.quickTo(el,'x',{duration:.85,ease:'power3.out'}),y:gsap.quickTo(el,'y',{duration:.85,ease:'power3.out'})})):[];
  let bounds,pointer,frame=0,release;
  const reset=()=>{
    if(frame)cancelAnimationFrame(frame);frame=0;
    if(reduced.matches||!visible||document.hidden) {
      setters.forEach(set=>{set.x.tween.pause();set.y.tween.pause();});
      if(gsap)gsap.set(floats,{clearProps:'transform'});
      hero.classList.remove('has-parallax');return;
    }
    setters.forEach(set=>{set.x(0);set.y(0);});
    clearTimeout(release);release=setTimeout(()=>hero.classList.remove('has-parallax'),950);
  };
  const update=()=>{
    frame=0;
    if(scene.dataset.previewActive==='true'||!fine.matches||reduced.matches||!visible||changing||document.hidden||!bounds||hero.dataset.sceneReady!=='true')return;
    const x=Math.max(-1,Math.min(1,(pointer.x-bounds.left)/bounds.width*2-1));
    const y=Math.max(-1,Math.min(1,(pointer.y-bounds.top)/bounds.height*2-1));
    [[5,3],[-7,-4]].forEach(([dx,dy],i)=>{setters[i]?.x(x*dx);setters[i]?.y(y*dy);});
    hero.classList.add('has-parallax');
  };
  hero.addEventListener('pointerenter',()=>{bounds=hero.getBoundingClientRect();clearTimeout(release);});
  hero.addEventListener('pointermove',event=>{
    if(!gsap||event.pointerType!=='mouse'||!fine.matches||reduced.matches||!visible||changing)return;
    if(!bounds)bounds=hero.getBoundingClientRect();
    pointer={x:event.clientX,y:event.clientY};if(!frame)frame=requestAnimationFrame(update);
  },{passive:true});
  hero.addEventListener('pointerleave',reset);
  scene.addEventListener('preview-state-change',reset);
  addEventListener('resize',()=>{bounds=hero.getBoundingClientRect();reset();},{passive:true});
  const visibility=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible){entrance?.progress(1);transition?.progress(1);reset();}},{threshold:0});visibility.observe(hero);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){entrance?.progress(1);transition?.progress(1);reset();}});
  addEventListener('scroll',()=>{
    bounds=null;
    if(hero.classList.contains('has-parallax'))reset();
  },{passive:true});
  fine.addEventListener('change',reset);
  reduced.addEventListener('change',()=>{
    if(reduced.matches) {
      entrance?.progress(1);entrance?.kill();transition?.progress(1);transition?.kill();resetRigs();changing=false;
      if(frame)cancelAnimationFrame(frame);frame=0;
      setters.forEach(set=>{set.x.tween.pause();set.y.tween.pause();});
      if(gsap)gsap.set(floats,{clearProps:'transform'});
      hero.classList.remove('has-parallax');
    }
  });
  addEventListener('pagehide',()=>{reset();entrance?.progress(1);transition?.progress(1);});
})();
